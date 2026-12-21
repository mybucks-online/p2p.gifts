import { StrictMode, useContext } from "react";
import ReactDOM from "react-dom/client";
import styled, { ThemeProvider } from "styled-components";
import { registerSW } from "virtual:pwa-register";

import StoreProvider, { StoreContext } from "@p2p-gifts/contexts/Store";
import { loadInterFont } from "@p2p-gifts/lib/webFonts";
import GlobalStyle from "@p2p-gifts/styles/global";
import themes from "@p2p-gifts/styles/themes";

import App from "./App";

registerSW({ immediate: true });
loadInterFont();

/** Fills `#root` flex so `App` can use `flex: 1` down to the footer. */
const RootFill = styled.div`
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
`;

function ThemedApp() {
  const { theme } = useContext(StoreContext);
  return (
    <ThemeProvider theme={themes[theme]}>
      <GlobalStyle />
      <App />
    </ThemeProvider>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RootFill>
      <StoreProvider>
        <ThemedApp />
      </StoreProvider>
    </RootFill>
  </StrictMode>,
);
