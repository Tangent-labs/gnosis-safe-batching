import "dotenv/config";
import { encodeFunctionData, getAddress, parseEther } from "viem";
import MarketExternalActions from "../../abis/MarketExternalActions.json" with { type: "json" };
import { PROD_ADDRESSES } from "../../params/prod_addresses.js";
import { batchTxCreator } from "../../utils/batchTxCreator.js";

export async function main() {
    const MARKETS = PROD_ADDRESSES.MARKETS
    const stakeMarkets = MARKETS.STAKEDAO_VAULT

    const marketAbi = MarketExternalActions.abi;
    const markets = [getAddress(stakeMarkets.USDT_crvUSD), getAddress(stakeMarkets.reUSD_scrvUSD), getAddress(stakeMarkets.cbBTC_WBTC)]

    const newCaps = [parseEther("500000"), parseEther("500000"), parseEther("500000")]


    const txContent = []
    for (let index = 0; index < markets.length; index++) {
        const market = markets[index];
        const cap = newCaps[index];

        // APPROVE MARKET TO SPEND LP
        const setMaxMarketDebtData = encodeFunctionData(({
            abi: marketAbi,
            functionName: "setMaxMarketDebt",
            args: [cap]
        }))

        txContent.push({
            to: market,
            value: "0",
            data: setMaxMarketDebtData
        })
    }



    await batchTxCreator(txContent)

}

main().catch(console.error);