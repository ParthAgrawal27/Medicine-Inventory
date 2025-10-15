"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useAccount } from "wagmi";
import { ethers } from "ethers";
import { WalletConnect } from "@/components/walletConnect";
import { useEthersSigner, useEthersProvider } from "@/hooks/useEthers";
import { CONTRACT_ABI, CONTRACT_ADDRESS, ACCESS_HELPERS } from "@/lib/contract";
import { decryptBytes, importKeyFromPassphrase, unpackEncrypted } from "@/lib/crypto";
import { fetchFromAnyGateway } from "@/lib/filecoin";
import { useHasAccess, useRequestAccess } from "@/hooks/useMedRecords";

export default function DoctorPage() {
  const { isConnected, address } = useAccount();
  const signer = useEthersSigner();
  const provider = useEthersProvider();
  const [patientAddr, setPatientAddr] = useState("");
  const [cid, setCid] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [decryptedUrl, setDecryptedUrl] = useState<string | null>(null);
  const secureReady = typeof window !== "undefined" && (window as any).isSecureContext && !!(globalThis as any).crypto?.subtle;
  const requestAccess = useRequestAccess();
  const hasAccessQuery = useHasAccess(patientAddr || undefined, cid || undefined);

  const onRequestAccess = async () => {
    try {
      setBusy(true);
      setError(null);
      if (!isConnected || !signer) throw new Error("Connect wallet");
      if (!cid) throw new Error("Enter CID");
      await requestAccess.mutateAsync(cid);
    } catch (e) {
      const err = e as { message?: string };
      setError(err?.message || "Failed to request access");
    } finally {
      setBusy(false);
    }
  };

  const onCheckAccess = async () => {
    try {
      setBusy(true);
      setError(null);
      if (!ethers.isAddress(patientAddr)) throw new Error("Enter valid patient address");
      if (!cid) throw new Error("Enter CID");
      const data = await hasAccessQuery.refetch();
      setHasAccess(Boolean(data.data?.allowed));
      setExpiresAt(data.data?.expiresAt || null);
    } catch (e) {
      const err = e as { message?: string };
      setError(err?.message || "Failed to check access");
    } finally {
      setBusy(false);
    }
  };

  const onFetchAndDecrypt = async () => {
    try {
      setBusy(true);
      setError(null);
      setDecryptedUrl(null);
      if (!secureReady) throw new Error("Crypto requires a secure context. Open via http://localhost:3001 or HTTPS.");
      if (!hasAccess) throw new Error("No access");
      if (!cid) throw new Error("Enter CID");
      if (!passphrase) throw new Error("Enter passphrase shared by patient");
      const res = await fetch(`/api/ipfs/${encodeURIComponent(cid)}`);
      if (!res.ok) throw new Error("Failed to fetch encrypted file");
      const encBuf = await res.arrayBuffer();
      const key = await importKeyFromPassphrase(passphrase);
      const payload = unpackEncrypted(encBuf);
      const plainBuf = await decryptBytes(payload, key);
      const objectUrl = URL.createObjectURL(new Blob([new Uint8Array(plainBuf)]));
      setDecryptedUrl(objectUrl);
    } catch (e) {
      const err = e as { message?: string };
      setError(err?.message || "Failed to fetch/decrypt");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-white-pattern">
      <section className="min-h-screen flex flex-col justify-between pb-10 md:pb-20">
        <div className="flex justify-between items-center pt-20 md:pt-32 container mx-auto px-4 md:px-16 ">
          <Link href="/">
            <Image className="cursor-pointer" src="/assets/logos/logo.svg" width={150} height={150} alt="FIL-B Logo" />
          </Link>
          <div>{!isConnected ? <WalletConnect /> : <span className="font-funnel-display">{address}</span>}</div>
        </div>

        <div className="container mx-auto px-4 md:px-16 max-w-3xl w-full">
          <h2 className="font-funnel-display text-2xl font-bold mb-6">Doctor: Request, Check, Fetch/Decrypt</h2>
          <div className="space-y-4">
            <input placeholder="Patient address (0x...)" value={patientAddr} onChange={(e) => setPatientAddr(e.target.value)} className="border px-3 py-2 w-full" />
            <input placeholder="CID" value={cid} onChange={(e) => setCid(e.target.value)} className="border px-3 py-2 w-full" />
            <div className="flex gap-2">
              <button disabled={busy || !isConnected} onClick={onRequestAccess} className={`px-4 py-2 ${busy ? "bg-gray-300" : "bg-blue-600 hover:bg-blue-700"} text-white`}>Request Access</button>
              <button disabled={busy} onClick={onCheckAccess} className={`px-4 py-2 ${busy ? "bg-gray-300" : "bg-gray-800 hover:bg-black"} text-white`}>Check Access</button>
            </div>
            {hasAccess !== null && (
              <p className="text-sm">Access: {hasAccess ? "granted" : "denied"} {expiresAt ? `(expires ${new Date(expiresAt * 1000).toLocaleString()})` : ""}</p>
            )}
            <input type="password" placeholder="Passphrase (from patient)" value={passphrase} onChange={(e) => setPassphrase(e.target.value)} className="border px-3 py-2 w-full" />
            <button disabled={busy || !hasAccess} onClick={onFetchAndDecrypt} className={`px-6 py-3 ${busy ? "bg-gray-300" : "bg-green-600 hover:bg-green-700"} text-white`}>Fetch & Decrypt</button>
            {decryptedUrl && (
              <a href={decryptedUrl} download="record.enc" className="text-blue-600 underline text-sm">Download file</a>
            )}
            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>
        </div>
      </section>
    </div>
  );
}


