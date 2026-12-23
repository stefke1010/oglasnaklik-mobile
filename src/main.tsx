
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import Oglas from "./Oglas";

const putanja = window.location.pathname.replace(/\/+$/, "") || "/";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {putanja === "/oglas" ? <Oglas /> : <App />}
  </React.StrictMode>,
);
