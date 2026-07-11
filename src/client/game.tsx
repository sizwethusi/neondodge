import "./index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import DodgePage from "./components/DodgePage";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <DodgePage />
  </StrictMode>
);