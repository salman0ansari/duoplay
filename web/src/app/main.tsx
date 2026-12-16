import { createRoot } from "react-dom/client";
import { Providers } from "./providers";
import { Router } from "./router";
import { initialize } from "../services/session";
import "../styles/base.css";
import "../games/rounds.css";
import "../games/classic/style.css";
import "../games/ludo/style.css";
import "../games/arcade/style.css";
import "../styles/games.css";
initialize();
createRoot(document.getElementById("root")!).render(
  <Providers>
    <Router />
  </Providers>,
);
import "../services/install";
import "../styles/theme.css";
