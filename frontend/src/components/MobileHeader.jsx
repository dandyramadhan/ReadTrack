import React from "react";
import { ICONS } from "../utils/icons";
import "./MobileHeader.css";

export default function MobileHeader() {
  return (
    <header className="mobile-topbar">
      <img
        src={ICONS.appLogo}
        alt="Logo ReadTrack"
        className="mobile-topbar-logo"
      />
      <span className="mobile-topbar-name">ReadTrack</span>
    </header>
  );
}
