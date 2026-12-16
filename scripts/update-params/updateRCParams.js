import "dotenv/config";
import { encodeFunctionData } from "viem";
import RewardsAccumulator from "../../abis/RewardsAccumulator.json" with { type: "json" };

import { PROD_ADDRESSES } from "../../params/prod_addresses.js";
import { batchTxCreator } from "../../utils/batchTxCreator.js";

export async function main() {
    const MARKETS = PROD_ADDRESSES.MARKETS

    const markets = [MARKETS.STAKEDAO_VAULT.BOLD_USDC]
    const rcParams = [500, 1, 10_000, 0, 0, 0]

    const txContent = []
    for (let index = 0; index < markets.length; index++) {
        const market = markets[index];

        // Update reward cut parameters of a list of markets
        const updateData = encodeFunctionData(({
            abi: RewardsAccumulator.abi,
            functionName: "updateRCParams",
            args: [
                market,
                rcParams
            ]
        }))

        txContent.push({
            to: PROD_ADDRESSES.REWARDS_ACCUMULATOR,
            value: "0",
            data: updateData
        },)

    }

    await batchTxCreator(txContent)

}

main().catch(console.error);
