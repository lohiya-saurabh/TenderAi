/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Origin of the API when it is not the origin serving the web app. */
  readonly VITE_API_URL?: string;
}
