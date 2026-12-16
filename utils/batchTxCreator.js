import SafeApiKit from "@safe-global/api-kit";
import Safe from "@safe-global/protocol-kit";
import { createDecipheriv, scryptSync } from "node:crypto";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { keccak256, toHex } from "viem";
import { privateKeyToAccount } from "viem/accounts";

// Hidden terminal prompt, so the key never has to live in .env
function promptSecret(question) {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => { if (s.startsWith(question)) rl.output.write(s); };
    return new Promise(resolve => rl.question(question, (answer) => {
        rl.output.write("\n");
        rl.close();
        resolve(answer.trim());
    }));
}

// Decrypts a Foundry keystore (~/.foundry/keystores/<name>, v3 scrypt format)
async function decryptKeystore(name) {
    const { crypto: c } = JSON.parse(readFileSync(join(homedir(), ".foundry/keystores", name), "utf8"));
    const { n, r, p, dklen, salt } = c.kdfparams;
    const password = await promptSecret(`Password for keystore "${name}": `);
    const key = scryptSync(password, Buffer.from(salt, "hex"), dklen, { N: n, r, p, maxmem: 256 * n * r });
    const ciphertext = Buffer.from(c.ciphertext, "hex");
    if (keccak256(Buffer.concat([key.subarray(16, 32), ciphertext])).slice(2) !== c.mac) throw new Error("Wrong keystore password");
    const decipher = createDecipheriv(c.cipher, key.subarray(0, 16), Buffer.from(c.cipherparams.iv, "hex"));
    return toHex(Buffer.concat([decipher.update(ciphertext), decipher.final()]));
}

const ADMIN_TAN = "0x461B62CB3A7e9Df8f800aE058AE92F855F2c27Ca";

// KEYSTORE=<foundry account name> (~/.foundry/keystores)
async function getPrivateKey() {
    if (!process.env.KEYSTORE) throw new Error("KEYSTORE is not set (Foundry account name in ~/.foundry/keystores)");
    return decryptKeystore(process.env.KEYSTORE);
}

export async function batchTxCreator(safeTransactions) {
    const safeApiService = new SafeApiKit({
        chainId: 1n, apiKey: process.env.SAFE_KEY
    });

    const rpcUrl = process.env.RPC_URL;
    if (!rpcUrl) throw new Error("RPC_URL is not set");
    const privateKey = await getPrivateKey();
    const safeAddress = ADMIN_TAN;

    const account = privateKeyToAccount(privateKey);

    // Initialisation of SDK
    const safeSdk = await Safe.init({
        provider: rpcUrl,
        signer: privateKey,
        safeAddress
    });

    const nextNonce = await safeApiService.getNextNonce(safeAddress);

    // Create safe tx
    const safeTx = await safeSdk.createTransaction({
        transactions: safeTransactions,
        options: {
            nonce: nextNonce
        }
    });

    // Get tx Hash
    const safeTxHash = await safeSdk.getTransactionHash(safeTx);

    // Sign 
    const sig = await safeSdk.signTransaction(safeTx, 'eth_sign');

    const signature = Array.from(sig.signatures.values())[0];

    // Broadcast signature to API
    await safeApiService.proposeTransaction({
        safeAddress,
        safeTransactionData: safeTx.data,
        safeTxHash,
        senderAddress: account.address,
        senderSignature: signature.data
    });
    console.log(`Proposed ${safeTxHash} to Safe ${safeAddress}`);

    return { rpcUrl, safeSdk, safeAddress, account, safeApiService }
}