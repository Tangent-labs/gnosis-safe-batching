import "dotenv/config";

import { COMMON_ERC20S, CURVE_LPS } from "@tangent/defi-resources";
import { encodeFunctionData, parseEther } from "viem";
import MarketCreator from "../../abis/MarketCreator.json" with { type: "json" };
import { IR_PARAMS_HEC_USD_S, IR_PARAMS_HEC_VOL_BASE, IR_PARAMS_LEC_USD_A, IR_PARAMS_LEC_USD_B, IR_PARAMS_LEC_VOL_BASE } from "../../params/irParams.js";
import { RC_PARAMS_HEC_USD_BASE, RC_PARAMS_HEC_VOL_BASE, RC_PARAMS_LEC_USD_S_A_B, RC_PARAMS_LEC_VOL_BASE } from "../../params/rcParams.js";

import { SDT_crvUSD_frxUSD_VAULT, SDT_frxUSD_OUSD_VAULT, SDT_frxUSD_scrvUSD_VAULT, SDT_msETH_OETH_VAULT, SDT_reUSD_sDOLA_VAULT } from "@tangent/defi-resources/build/ressources/erc20/stakeDao.js";
import { PROD_ADDRESSES } from "../../params/prod_addresses.js";
import { batchTxCreator } from "../../utils/batchTxCreator.js";



async function main() {
    const abiMarketCreator = MarketCreator.abi;

    const data = encodeFunctionData(({
        abi: abiMarketCreator,
        functionName: "createStakeDaoVaultV2Market",
        args: [
            [
                CURVE_LPS.DUO_PYUSD_crvUSD,
                PROD_ADDRESSES.ORACLES.CURVE_LP_STABLE_DUO.PYUSD_crvUSD,
                84_000, // MaxLTV
                85_250, // LT
                20_000, // Liquidation Fee
                0, // 1M
                parseEther("2000"), // Min Loan
                [COMMON_ERC20S.CRV, "0x5D29949F8e64fA2f9cB2B1Fa190244b9413bc3Ea"],
                "StakeDao Vault - PYUSD/crvUSD"
            ],
            "0x0F67C05A034fEC0183ad74d3be42c8Ba27F6c4c4",
            IR_PARAMS_LEC_USD_A,
            RC_PARAMS_LEC_USD_S_A_B
        ]
    }))

    await batchTxCreator([{
        to: PROD_ADDRESSES.MARKET_CREATOR,
        value: "0",
        data: data,
    }])
}

main().catch(console.error);