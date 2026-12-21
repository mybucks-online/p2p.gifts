import { useEffect, useMemo, useState } from "react";

import type EvmAccount from "@p2p-gifts/lib/account/evm";
import { DEFAULT_CHAIN_ID, DEFAULT_NETWORK } from "@p2p-gifts/lib/conf";

// ethers + @mybucks.online/core are heavy: load them only once a wallet exists,
// so the landing page doesn't download them.
let EvmAccountClass: typeof EvmAccount | null = null;
const loadEvmAccount = () =>
  import("@p2p-gifts/lib/account/evm").then(({ default: cls }) => {
    EvmAccountClass = cls;
  });

/** Wallet ready only after passphrase+PIN → Scrypt → hash → account. */
const useWalletAccount = (hash: string) => {
  const [network, setNetwork] = useState<string>(DEFAULT_NETWORK);
  const [chainId, setChainId] = useState(DEFAULT_CHAIN_ID);
  const [loaded, setLoaded] = useState(EvmAccountClass !== null);

  useEffect(() => {
    if (!hash || loaded) {
      return;
    }
    let active = true;
    loadEvmAccount().then(() => {
      if (active) {
        setLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, [hash, loaded]);

  const account: EvmAccount | null = useMemo(
    () =>
      !hash || !loaded || !EvmAccountClass
        ? null
        : new EvmAccountClass(hash, chainId),
    [hash, chainId, loaded],
  );

  const updateNetwork = (net: string, id: number) => {
    setNetwork(net);
    setChainId(id);
  };

  const reset = () => {
    setNetwork(DEFAULT_NETWORK);
    setChainId(DEFAULT_CHAIN_ID);
  };

  return {
    network,
    chainId,
    account,
    setNetwork,
    setChainId,
    updateNetwork,
    reset,
  };
};

export default useWalletAccount;
