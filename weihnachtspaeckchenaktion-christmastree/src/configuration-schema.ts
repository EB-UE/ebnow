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

import { UiSchema } from "@rjsf/utils";
import { JSONSchema7 } from "json-schema";

/**
 * schema used for generation of the configuration dialog
 * see https://rjsf-team.github.io/react-jsonschema-form/docs/ for documentation
 */
export const configurationSchema: JSONSchema7 = {
  properties: {
    anzeigen: {
      type: "string",
      title: "Soll die Päckchenaktion angezeigt werden?",
      enum: ["true", "false"],
      default: "true",
    },
    anzahlpaeckchen: {
      type: "string",
      title: "Anzahl der Päckchen",
      pattern: "^\\d*$",
      default: "0",
    },
    maxanzahl: {
      type: "string",
      title: "Ziel der Aktion (max. Anzahl Päckchen)",
      pattern: "^\\d*$",
      default: "90",
    },
    beitraglink: {
      type: "string",
      title: "Link zum EBnow-Beitrag",
    },
  },
};

/**
 * schema to add more customization to the form's look and feel
 * @see https://rjsf-team.github.io/react-jsonschema-form/docs/api-reference/uiSchema
 */
export const uiSchema: UiSchema = {
  anzeigen: {
    "ui:enumNames": ["Ja", "Nein"],
    "ui:help": "Nein: Die Aktion wird im Intranet nicht angezeigt. Im Editor bleibt sie sichtbar.",
  },
  anzahlpaeckchen: {
    "ui:placeholder": "z. B. 42",
    "ui:help": "Aktuelle Anzahl der gesammelten Päckchen (nur ganze Zahlen).",
  },
  maxanzahl: {
    "ui:placeholder": "z. B. 90",
    "ui:help": "Ziel der Aktion (nur ganze Zahlen). Leer oder ungültig: 90.",
  },
  beitraglink: {
    "ui:placeholder": "https://...",
    "ui:help": "Optional. Wird als Button unter der Aktion angezeigt.",
  },
};
