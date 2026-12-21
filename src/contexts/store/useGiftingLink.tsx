import { useEffect, useMemo, useState } from "react";

import {
  findNetworkNameByChainId,
  GIFTING_LINK_ORIGIN,
  WALLET_URL_PARAM,
} from "@p2p-gifts/lib/conf";

type GenerateToken = typeof import("@mybucks.online/core").generateToken;

// @mybucks.online/core is heavy: load it only once credentials exist,
// so the landing page doesn't download it.
let generateToken: GenerateToken | null = null;
const loadGenerateToken = () =>
  import("@mybucks.online/core").then((core) => {
    generateToken = core.generateToken;
  });

const useGiftingLink = (
  passphrase: string,
  pin: string,
  hash: string,
  chainId: number,
  legacy: boolean,
) => {
  const ready = Boolean(passphrase && pin && hash);
  const [loaded, setLoaded] = useState(generateToken !== null);

  useEffect(() => {
    if (!ready || loaded) {
      return;
    }
    let active = true;
    loadGenerateToken().then(() => {
      if (active) {
        setLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, [ready, loaded]);

  const giftingLink = useMemo(() => {
    if (!ready || !loaded || !generateToken) {
      return "";
    }
    const networkName = findNetworkNameByChainId(chainId);
    const token = generateToken(passphrase, pin, networkName, legacy);
    if (!token) {
      return "";
    }
    return `${GIFTING_LINK_ORIGIN}#${WALLET_URL_PARAM}=${token}`;
  }, [ready, loaded, passphrase, pin, chainId, legacy]);

  return { giftingLink };
};

export default useGiftingLink;
