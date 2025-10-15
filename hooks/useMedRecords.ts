"use client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ethers } from "ethers";
import { useEthersSigner, useEthersProvider } from "@/hooks/useEthers";
import { CONTRACT_ABI, CONTRACT_ADDRESS, ACCESS_HELPERS } from "@/lib/contract";
import { uploadBlobToFilecoin } from "@/lib/filecoin";
import { EncryptedPayload } from "@/lib/crypto";

export function useContractInstances() {
  const signer = useEthersSigner();
  const provider = useEthersProvider();
  const write = signer ? new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI as ethers.InterfaceAbi, signer) : null;
  const read = provider ? new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI as ethers.InterfaceAbi, provider) : null;
  return { write, read } as const;
}

export function useStoreCid() {
  const { write } = useContractInstances();
  return useMutation({
    mutationKey: ["storeCid"],
    mutationFn: async (cid: string) => {
      if (!write) throw new Error("Wallet not connected");
      const tx = await write[ACCESS_HELPERS.functionNames.store](cid);
      await tx.wait();
      return cid;
    },
  });
}

export function useGrantAccess() {
  const { write } = useContractInstances();
  return useMutation({
    mutationKey: ["grantAccess"],
    mutationFn: async (args: { doctor: string; cid: string; expiresAt: number }) => {
      if (!write) throw new Error("Wallet not connected");
      if (!write[ACCESS_HELPERS.functionNames.grantAccess]) return null;
      const tx = await write[ACCESS_HELPERS.functionNames.grantAccess](args.doctor, args.cid, args.expiresAt);
      await tx.wait();
      return true;
    },
  });
}

export function useRequestAccess() {
  const { write } = useContractInstances();
  return useMutation({
    mutationKey: ["requestAccess"],
    mutationFn: async (cid: string) => {
      if (!write) throw new Error("Wallet not connected");
      if (!write[ACCESS_HELPERS.functionNames.requestAccess]) return null;
      const tx = await write[ACCESS_HELPERS.functionNames.requestAccess](cid);
      await tx.wait();
      return true;
    },
  });
}

export function useHasAccess(patient: string | undefined, cid: string | undefined) {
  const { read } = useContractInstances();
  return useQuery({
    queryKey: ["hasAccess", patient, cid],
    enabled: Boolean(read && patient && cid),
    queryFn: async () => {
      const [allowed, expiresAt] = await read![ACCESS_HELPERS.functionNames.hasAccess](patient, cid);
      return { allowed: Boolean(allowed), expiresAt: Number(expiresAt) };
    },
    refetchOnWindowFocus: false,
  });
}


