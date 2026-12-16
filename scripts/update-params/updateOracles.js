import "dotenv/config";
import { createPublicClient, encodeFunctionData, http } from "viem";
import { mainnet } from 'viem/chains';
import MarketExternalActions from "../../abis/MarketExternalActions.json" with { type: "json" };

import { PROD_ADDRESSES } from "../../params/prod_addresses.js";
import { batchTxCreator } from "../../utils/batchTxCreator.js";

export async function main() {
    const MARKETS = PROD_ADDRESSES.MARKETS

    const markets = [
        MARKETS.STAKEDAO_VAULT.frxUSD_sUSDS,
        MARKETS.STAKEDAO_VAULT.frxUSD_sDOLA,
        MARKETS.STAKEDAO_VAULT.reUSD_sDOLA,
    ]

    const newOracles = [
        PROD_ADDRESSES.ORACLES.CURVE_LP_STABLE_DUO.frxUSD_sUSDS_V2,
        PROD_ADDRESSES.ORACLES.CURVE_LP_STABLE_DUO.frxUSD_sDOLA_V2,
        PROD_ADDRESSES.ORACLES.CURVE_LP_STABLE_DUO.reUSD_sDOLA_V2,
    ]
    const publicClient = createPublicClient({
        chain: mainnet,
        transport: http(process.env.RPC_URL),
    })
    const txContent = []
    for (let i = 0; i < markets.length; i++) {
        const marketAddress = markets[i];

        // Update parameters of IR on a list of markets
        const updateOracles = encodeFunctionData(({
            abi: MarketExternalActions.abi,
            functionName: "setCollatOracle",
            args: [newOracles[i]]
        }))

        txContent.push({
            to: marketAddress,
            value: "0",
            data: updateOracles
        },)

    }

    await batchTxCreator(txContent)

}

main().catch(console.error);