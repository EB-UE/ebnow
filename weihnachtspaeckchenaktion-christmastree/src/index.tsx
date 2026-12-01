/*!
 * Copyright 2026, Staffbase SE and contributors.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import React, { ReactElement, useEffect, useMemo, useState } from "react";
import ReactDOM from "react-dom/client";
import { BaseBlock, BlockAttributes, BlockDefinition, BlockFactory, ExternalBlockDefinition } from "widget-sdk";
import { configurationSchema, uiSchema } from "./configuration-schema";
import icon from "../resources/icon.svg";
import pkg from "../package.json";

export interface WeihnachtspaeckchenProps extends BlockAttributes {
  /** "true" blendet das Widget ein, alles andere blendet es aus */
  anzeigen?: string;
  /** Aktuelle Anzahl der Päckchen */
  anzahlPaeckchen?: string;
  /** Ziel der Aktion in Päckchen, z. B. 90 */
  maxAnzahl?: string;
  /** Link zum EBnow-Beitrag, optional */
  beitragLink?: string;
  /** Im Editor immer anzeigen, damit Redakteure eine Vorschau sehen */
  vorschau?: boolean;
}

/** Standardziel, falls kein gültiger Wert konfiguriert ist */
export const STANDARD_ZIEL = 90;

/* Styles werden direkt in der Komponente ausgeliefert, damit sie im Intranet immer greifen */
const STYLES = `
.weihnachts-paeckchen {
  font-family: Roboto, sans-serif;
  text-align: center;
  width: 100%;
  max-width: 500px;
  margin: 0 auto;
  box-sizing: border-box;
}
.weihnachts-paeckchen-baum {
  width: 100%;
  position: relative;
  margin: 0 auto;
}
.weihnachts-paeckchen-baum-inner {
  height: 0;
  padding-top: 100%;
  position: relative;
}
.weihnachts-paeckchen-punkt {
  position: absolute;
  line-height: 1;
  filter: grayscale(100%);
  transition: filter 0.4s ease;
}
.weihnachts-paeckchen-punkt.on {
  filter: grayscale(0);
}
.weihnachts-paeckchen-zaehler {
  font-weight: 600;
  line-height: 1;
  margin-top: 8px;
}
.weihnachts-paeckchen-zahl {
  font-size: 4em;
  color: #bf2235;
}
.weihnachts-paeckchen-label {
  display: block;
}
.weihnachts-paeckchen-titel {
  display: block;
  margin-top: 8px;
  font-weight: 400;
}
.weihnachts-paeckchen-link {
  display: inline-block;
  margin-top: 12px;
  padding: 8px 16px;
  border-radius: 8px;
  background: var(--dyn-bg);
  color: var(--dyn-text);
  font-weight: 600;
  text-decoration: none;
}
.weihnachts-paeckchen-link:hover {
  background: var(--sb-content-button-primary-background-hover-color);
}
.weihnachts-paeckchen-link:focus-visible {
  outline: 3px solid #bf2235;
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .weihnachts-paeckchen-punkt {
    transition: none;
  }
}
`;

/** Zeilen des Baums: Startspalte und Anzahl der Punkte (identisch zur bisherigen Version) */
const BAUM: { start: number; length: number }[] = [
  { start: 9, length: 9 },
  { start: 5, length: 17 },
  { start: 3, length: 21 },
  { start: 1, length: 25 },
  { start: 2, length: 23 },
  { start: 3, length: 21 },
  { start: 4, length: 19 },
  { start: 5, length: 17 },
  { start: 6, length: 15 },
  { start: 4, length: 19 },
  { start: 5, length: 17 },
  { start: 6, length: 15 },
  { start: 7, length: 13 },
  { start: 8, length: 11 },
  { start: 9, length: 9 },
  { start: 7, length: 13 },
  { start: 8, length: 11 },
  { start: 9, length: 9 },
  { start: 10, length: 7 },
  { start: 11, length: 5 },
  { start: 12, length: 3 },
  { start: 13, length: 1 },
  { start: 0, length: 0 }, // leere Zeile, damit der Stern mehr Platz hat
  { start: 13, length: 1 },
];

/** Sonderpositionen: Emoji und Skalierung für die Punkte mit diesen Indizes */
const SONDER: { emoji: string; positionen: number[]; scale: number }[] = [
  { emoji: "⭐", positionen: [300], scale: 3 },
  { emoji: "💜", positionen: [233], scale: 1.5 },
  { emoji: "🟡", positionen: [16, 62, 95, 123, 128, 137, 210, 275, 293], scale: 1.5 },
  { emoji: "⚪", positionen: [52, 159, 166, 218, 272], scale: 1.5 },
  { emoji: "😸", positionen: [199], scale: 1.5 },
  { emoji: "🔴", positionen: [6, 42, 102, 190, 212, 257, 295], scale: 1.5 },
  { emoji: "🟣", positionen: [2, 130, 170, 240, 284], scale: 1.5 },
  { emoji: "🕯️", positionen: [47, 71, 167, 185, 251, 263], scale: 1.5 },
];

interface Punkt {
  index: number;
  left: number;
  bottom: number;
  emoji: string;
  scale: number;
}

/** Deterministischer Pseudozufall, damit die Skalierung bei jedem Render gleich bleibt */
function pseudoZufall(n: number): number {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/** Alle Punkte des Baums einmal berechnen */
const PUNKTE: Punkt[] = (() => {
  const result: Punkt[] = [];
  let index = 0;
  BAUM.forEach((zeile, zeilenIndex) => {
    let spalte = zeile.start - 1;
    for (let j = 0; j < zeile.length; j++) {
      const sonder = SONDER.find((s) => s.positionen.includes(index));
      result.push({
        index,
        left: spalte * 4,
        bottom: zeilenIndex * 4,
        emoji: sonder?.emoji ?? "🟢",
        scale: sonder ? sonder.scale : 0.8 + pseudoZufall(index) * 0.4,
      });
      spalte++;
      index++;
    }
  });
  return result;
})();

export const Weihnachtspaeckchen = ({
  anzeigen,
  anzahlPaeckchen,
  maxAnzahl,
  beitragLink,
  vorschau = false,
}: WeihnachtspaeckchenProps): ReactElement | null => {
  /* Ja: Widget wird angezeigt. Nein: wird ausgeblendet. Im Editor (vorschau) immer anzeigen. */
  const sichtbar = vorschau || anzeigen === "true";

  /* Ziel: gültige positive Zahl aus der Konfiguration, sonst Standardwert */
  const ziel = useMemo(() => {
    const n = parseInt(maxAnzahl ?? "", 10);
    return Number.isFinite(n) && n > 0 ? n : STANDARD_ZIEL;
  }, [maxAnzahl]);

  /* Ungültige oder negative Eingaben zählen als 0, mehr als das Ziel wird auf das Ziel begrenzt */
  const anzahl = useMemo(() => {
    const n = parseInt(anzahlPaeckchen ?? "", 10);
    return Number.isFinite(n) && n > 0 ? Math.min(n, ziel) : 0;
  }, [anzahlPaeckchen, ziel]);

  /* Anzahl der leuchtenden Punkte: proportional zum Fortschritt, beim Ziel alle (inkl. Stern) */
  const lichtZiel = anzahl >= ziel ? PUNKTE.length : Math.ceil((anzahl * PUNKTE.length) / ziel);

  const [licht, setLicht] = useState(0);

  /* Animation: Punkte leuchten nacheinander auf. Bei reduzierter Bewegung sofort. */
  useEffect(() => {
    const reduceMotion =
      typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduceMotion) {
      setLicht(lichtZiel);
      return;
    }
    let aktuell = 0;
    let frame = 0;
    const tick = () => {
      aktuell = Math.min(lichtZiel, aktuell + 4);
      setLicht(aktuell);
      if (aktuell < lichtZiel) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [lichtZiel]);

  /* Angezeigter Zählerstand, passend zu den leuchtenden Punkten */
  const angezeigt = anzahl;

  if (!sichtbar) return null;

  const beitragHref = beitragLink?.trim() ? beitragLink.trim() : undefined;

  return (
    <div className="weihnachts-paeckchen">
      <style>{STYLES}</style>

      <div className="weihnachts-paeckchen-baum">
        <div
          className="weihnachts-paeckchen-baum-inner"
          role="img"
          aria-label={`${angezeigt} von ${ziel} Päckchen gesammelt`}
        >
          {PUNKTE.map((p) => (
            <div
              key={p.index}
              className={`weihnachts-paeckchen-punkt${p.index < licht ? " on" : ""}`}
              style={{
                left: `${p.left}%`,
                bottom: `${p.bottom}%`,
                transform: `scale(${p.scale})`,
              }}
              aria-hidden="true"
            >
              {p.emoji}
            </div>
          ))}
        </div>
      </div>

      <div className="weihnachts-paeckchen-zaehler">
        <span className="weihnachts-paeckchen-zahl">{`${angezeigt}/${ziel}`}</span>
        <span className="weihnachts-paeckchen-label">Geschenke</span>
        <span className="weihnachts-paeckchen-titel">Weihnachtspäckchenaktion 2026</span>
      </div>

      {beitragHref && (
        <a className="weihnachts-paeckchen-link" href={beitragHref} target="_blank" rel="noopener noreferrer">
          Zum EBnow-Beitrag
        </a>
      )}
    </div>
  );
};

/* Widget-Registrierung */

/**
 * Attribute names are lowercase, because HTML normalises attribute names to lowercase.
 * They must match the keys of the configuration schema.
 */
const widgetAttributes: string[] = ["anzeigen", "anzahlpaeckchen", "maxanzahl", "beitraglink"];

/**
 * This factory creates the class which is registered with the tagname in the `custom element registry`
 * Gets the parental class and a set of helper utilities provided by the hosting application.
 */
const factory: BlockFactory = (BaseBlockClass, _widgetApi) => {
  return class WeihnachtspaeckchenBlock extends BaseBlockClass implements BaseBlock {
    private _root: ReactDOM.Root | null = null;

    public constructor() {
      super();
    }

    private readProps(vorschau = false): WeihnachtspaeckchenProps {
      return {
        anzeigen: this.getAttribute("anzeigen") ?? undefined,
        anzahlPaeckchen: this.getAttribute("anzahlpaeckchen") ?? undefined,
        maxAnzahl: this.getAttribute("maxanzahl") ?? undefined,
        beitragLink: this.getAttribute("beitraglink") ?? undefined,
        contentLanguage: this.contentLanguage,
        vorschau,
      };
    }

    public renderBlock(container: HTMLElement): void {
      this._root ??= ReactDOM.createRoot(container);
      this._root.render(<Weihnachtspaeckchen {...this.readProps()} />);
    }

    /** Editor-Vorschau: zeigt das Widget immer an, unabhängig von "Soll die Aktion angezeigt werden?" */
    public renderBlockInEditor(container: HTMLElement): void {
      this._root ??= ReactDOM.createRoot(container);
      this._root.render(<Weihnachtspaeckchen {...this.readProps(true)} />);
    }

    /**
     * The observed attributes, where the widgets reacts on.
     */
    public static get observedAttributes(): string[] {
      return widgetAttributes;
    }

    /**
     * Callback invoked on every change of an observed attribute. Call the parental method before
     * applying own logic.
     */
    public attributeChangedCallback(...args: [string, string | undefined, string | undefined]): void {
      super.attributeChangedCallback.apply(this, args);
    }
  };
};

/**
 * The definition of the block, to let it successful register to the hosting application
 */
const blockDefinition: BlockDefinition = {
  name: "weihnachtspaeckchenaktion-christmastree",
  factory: factory,
  attributes: widgetAttributes,
  blockLevel: "block",
  configurationSchema: configurationSchema,
  uiSchema: uiSchema,
  label: "Weihnachtspäckchenaktion",
  iconUrl: icon,
};

/**
 * Wrapping definition, which defines meta informations about the block.
 */
const externalBlockDefinition: ExternalBlockDefinition = {
  blockDefinition,
  author: pkg.author,
  version: pkg.version,
};

/**
 * This call is mandatory to register the block in the hosting application.
 */
window.defineBlock(externalBlockDefinition);
