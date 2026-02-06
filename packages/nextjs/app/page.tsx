"use client";

import { useState } from "react";
import { Address, AddressInput } from "@scaffold-ui/components";
import type { NextPage } from "next";
import { formatUnits, parseUnits, isAddress } from "viem";
import { useAccount } from "wagmi";
import { useScaffoldReadContract, useScaffoldWriteContract, useScaffoldEventHistory } from "~~/hooks/scaffold-eth";

const DELEGATE_ADDRESS = "0xdB4Bf2fb4F00C8F5303d1506bD1C04A906dBc3C1";

const formatClawd = (v: bigint | undefined): string => {
  if (!v) return "0";
  const n = parseFloat(formatUnits(v, 18));
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toFixed(0);
};

const Home: NextPage = () => {
  const { address } = useAccount();
  const [target, setTarget] = useState("");

  const { data: totalBurned } = useScaffoldReadContract({ contractName: "CLAWDDelegate", functionName: "totalBurned" });
  const { data: totalDelegations } = useScaffoldReadContract({ contractName: "CLAWDDelegate", functionName: "totalDelegations" });
  const { data: myDelegate } = useScaffoldReadContract({ contractName: "CLAWDDelegate", functionName: "delegateTo", args: [address] });
  const { data: myDelegators } = useScaffoldReadContract({ contractName: "CLAWDDelegate", functionName: "delegatorCount", args: [address] });
  const { data: allowance } = useScaffoldReadContract({ contractName: "CLAWD", functionName: "allowance", args: [address, DELEGATE_ADDRESS] });

  const { writeContractAsync: writeDel } = useScaffoldWriteContract("CLAWDDelegate");
  const { writeContractAsync: writeClawd } = useScaffoldWriteContract("CLAWD");

  const { data: delEvents } = useScaffoldEventHistory({
    contractName: "CLAWDDelegate", eventName: "Delegated", fromBlock: 0n, watch: true,
  });

  const needsApproval = !allowance || allowance < parseUnits("500", 18);
  const hasDelegation = myDelegate && myDelegate !== "0x0000000000000000000000000000000000000000";

  return (
    <div className="flex flex-col items-center grow pt-6 px-4 pb-12">
      <div className="w-full max-w-xl">
        <div className="text-center mb-8">
          <h1 className="text-5xl mb-4">🤝</h1>
          <h2 className="text-3xl font-bold mb-2">CLAWD Delegate</h2>
          <p className="opacity-60">Liquid delegation. 500 CLAWD burned per change.</p>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="bg-base-200 rounded-xl p-3 text-center">
            <p className="text-xl font-bold">{totalDelegations?.toString() || "0"}</p>
            <p className="text-xs opacity-60">Active Delegations</p>
          </div>
          <div className="bg-base-200 rounded-xl p-3 text-center">
            <p className="text-xl font-bold text-error">{formatClawd(totalBurned)}</p>
            <p className="text-xs opacity-60">Burned 🔥</p>
          </div>
        </div>

        {address && (
          <div className="bg-base-200 rounded-2xl p-6 mb-6">
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="text-center">
                <p className="text-sm opacity-60">You delegate to</p>
                {hasDelegation ? <Address address={myDelegate} /> : <p className="font-bold opacity-40">Nobody</p>}
              </div>
              <div className="text-center">
                <p className="text-sm opacity-60">Delegators to you</p>
                <p className="font-bold">{myDelegators?.toString() || "0"}</p>
              </div>
            </div>

            {needsApproval ? (
              <button className="btn btn-warning w-full" onClick={async () => { try { await writeClawd({ functionName: "approve", args: [DELEGATE_ADDRESS, parseUnits("999999999", 18)] }); } catch {} }}>Approve CLAWD</button>
            ) : (
              <>
                <div className="mb-3"><AddressInput value={target} onChange={setTarget} placeholder="Delegate to address" /></div>
                <button className="btn btn-primary w-full mb-2" disabled={!target || !isAddress(target)} onClick={async () => { try { await writeDel({ functionName: "delegate", args: [target as `0x${string}`] }); setTarget(""); } catch {} }}>
                  Delegate (500 CLAWD)
                </button>
                {hasDelegation && (
                  <button className="btn btn-error btn-outline w-full" onClick={async () => { try { await writeDel({ functionName: "undelegate" }); } catch {} }}>Undelegate</button>
                )}
              </>
            )}
          </div>
        )}

        {(delEvents || []).length > 0 && (
          <div className="space-y-2">
            {(delEvents || []).slice(0, 10).reverse().map((e, i) => (
              <div key={i} className="bg-base-200 rounded-xl p-3 flex justify-between items-center text-sm">
                <Address address={(e.args as any).from} />
                <span className="opacity-40">→</span>
                <Address address={(e.args as any).to} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;
