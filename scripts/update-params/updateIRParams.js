import "dotenv/config";
import { createPublicClient, encodeFunctionData, getContract, http } from "viem";
import { mainnet } from 'viem/chains';
import IRCalculator from "../../abis/IRCalculator.json" with { type: "json" };

import { PROD_ADDRESSES } from "../../params/prod_addresses.js";
import { batchTxCreator } from "../../utils/batchTxCreator.js";
import { IR_PARAMS_HEC_USD_BASE_V2, IR_PARAMS_LEC_USD_BC_V2, IR_PARAMS_LEC_USD_S_PLUS_V2, IR_PARAMS_LEC_USD_SA_V2 } from "../../params/irParams.js";

export async function main() {
    const MARKETS = PROD_ADDRESSES.MARKETS
    const STAKE_MARKETS = MARKETS.STAKEDAO_VAULT;
    const FXN = MARKETS.CONVEX_FXN;

    const marketitos = [
        // [
        //     [
        //         STAKE_MARKETS.BOLD_USDC,
        //         STAKE_MARKETS.frxUSD_sUSDS,
        //         MARKETS.CURVE_GAUGE.PYUSD_USDC,
        //         MARKETS.CURVE_GAUGE.RLUSD_USDC
        //     ],
        //     IR_PARAMS_LEC_USD_S_PLUS_V2
        // ],
        // [
        //     [
        //         STAKE_MARKETS.eUSD_USDC,
        //         STAKE_MARKETS.frxUSD_OUSD
        //     ],
        //     IR_PARAMS_LEC_USD_SA_V2
        // ],
        // [
        //     [
        //         STAKE_MARKETS.frxUSD_sDOLA,
        //         STAKE_MARKETS.USDT_crvUSD,
        //         STAKE_MARKETS.frxUSD_scrvUSD,
        //         STAKE_MARKETS.frxUSD_crvUSD,
        //         STAKE_MARKETS.PYUSD_crvUSD
        //     ],
        //     IR_PARAMS_LEC_USD_BC_V2
        // ],
        [
            [
                FXN.fxUSD_USDC,
                FXN.reUSD_fxUSD,
                STAKE_MARKETS.reUSD_scrvUSD,
                STAKE_MARKETS.reUSD_sDOLA,
                STAKE_MARKETS.frxUSD_DUSD
            ],
            IR_PARAMS_HEC_USD_BASE_V2
        ],
    ]
    const publicClient = createPublicClient({
        chain: mainnet,
        transport: http(process.env.RPC_URL),
    })
    const irCalculator = getContract({ abi: IRCalculator.abi, address: PROD_ADDRESSES.IR_CALCULATOR, client: publicClient })

    const txContent = []
    for (let i = 0; i < marketitos.length; i++) {
        const markets = marketitos[i][0];
        const params = marketitos[i][1];


        for (let j = 0; j < markets.length; j++) {
            const market = markets[j];

            // Update parameters of IR on a list of markets
            const updateData = encodeFunctionData(({
                abi: IRCalculator.abi,
                functionName: "updateIRParams",
                args: [
                    market,
                    params
                ]
            }))

            txContent.push({
                to: irCalculator.address,
                value: "0",
                data: updateData
            },)

        }



    }

    await batchTxCreator(txContent)

}

main().catch(console.error);