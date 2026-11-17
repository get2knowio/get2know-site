/** Types for dist-dirs.mjs (the runtime module is .mjs so next.config.mjs can import it). */
export declare const SERVER_DIST_DIR: string;
export declare const STATIC_DIST_DIR: string;
export declare function distDirFor(isStaticExport: boolean): string;
