"use client";
import Link from "next/link";
import Image from "next/image";
import { useState, useMemo } from "react";
import { useAccount } from "wagmi";
import { ethers } from "ethers";
import { WalletConnect } from "@/components/walletConnect";
import { useEthersSigner } from "@/hooks/useEthers";
import { CONTRACT_ABI, CONTRACT_ADDRESS, ACCESS_HELPERS } from "@/lib/contract";
import { fileToArrayBuffer, importKeyFromPassphrase, encryptBytes, packEncrypted } from "@/lib/crypto";
import { uploadBlobToFilecoin } from "@/lib/filecoin";
import { useGrantAccess, useStoreCid } from "@/hooks/useMedRecords";

export default function PatientPage() {
  const { isConnected, address } = useAccount();
  const signer = useEthersSigner();
  const [file, setFile] = useState<File | null>(null);
  const [passphrase, setPassphrase] = useState("");
  const [durationMinutes, setDurationMinutes] = useState<number>(60);
  const [doctorAddr, setDoctorAddr] = useState("");
  const [cid, setCid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const secureReady = typeof window !== "undefined" && (window as any).isSecureContext && !!(globalThis as any).crypto?.subtle;
  const storeCid = useStoreCid();
  const grantAccess = useGrantAccess();

  const expiresAt = useMemo(() => {
    const nowSec = Math.floor(Date.now() / 1000);
    return nowSec + Math.max(1, durationMinutes) * 60;
  }, [durationMinutes]);

  const onUploadAndGrant = async () => {
    try {
      setBusy(true);
      setError(null);
      setSuccess(null);
      if (!secureReady) throw new Error("Crypto requires a secure context. Open via http://localhost:3000 or HTTPS.");
      if (!isConnected || !signer) throw new Error("Connect wallet");
      if (!file) throw new Error("Select a file");
      if (!passphrase) throw new Error("Enter a passphrase to encrypt");
      if (!ethers.isAddress(doctorAddr)) throw new Error("Enter valid doctor address");
      if (address && doctorAddr.trim().toLowerCase() === address.trim().toLowerCase()) {
        throw new Error("Doctor address must be different from your own wallet address");
      }

      const plain = await fileToArrayBuffer(file);
      const key = await importKeyFromPassphrase(passphrase);
      const encrypted = await encryptBytes(plain, key);
      const packed = packEncrypted(encrypted);
      const encBlob = new Blob([packed], { type: "application/octet-stream" });

      const { cid } = await uploadBlobToFilecoin(encBlob);
      setCid(cid);

      await storeCid.mutateAsync(cid);
      await grantAccess.mutateAsync({ doctor: doctorAddr, cid, expiresAt });

      setSuccess(`Encrypted file uploaded and access granted. CID: ${cid}`);
    } catch (e) {
      const err = e as { message?: string };
      setError(err?.message || "Failed to upload/grant access");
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
          <h2 className="font-funnel-display text-2xl font-bold mb-6">Patient: Encrypt, Upload to Filecoin, Grant Access</h2>
          <div className="space-y-4">
            <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} className="block" />
            <input type="password" placeholder="Encryption passphrase" value={passphrase} onChange={(e) => setPassphrase(e.target.value)} className="border px-3 py-2 w-full" />
            <input type="text" placeholder="Doctor address (0x...)" value={doctorAddr} onChange={(e) => setDoctorAddr(e.target.value)} className="border px-3 py-2 w-full" />
            <div className="flex items-center gap-2">
              <label className="text-sm">Access duration (minutes)</label>
              <input type="number" min={1} value={durationMinutes} onChange={(e) => setDurationMinutes(parseInt(e.target.value || "60", 10))} className="border px-3 py-2 w-40" />
            </div>
            <button disabled={busy || !isConnected} onClick={onUploadAndGrant} className={`px-6 py-3 ${busy ? "bg-gray-300" : "bg-blue-600 hover:bg-blue-700"} text-white`}>{busy ? "Processing..." : "Upload & Grant Access"}</button>
            {cid && <p className="text-xs text-gray-500">CID: {cid}</p>}
            {error && <p className="text-sm text-red-600">{error}</p>}
            {success && <p className="text-sm text-green-600">{success}</p>}
          </div>
        </div>
      </section>
    </div>
  );
}


