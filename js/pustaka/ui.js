/* Preact 10 (MIT) dan htm 3 (Apache-2.0), disimpan di sini supaya aplikasi jalan tanpa internet. */
import { h, render, Fragment } from './preact.js';
import { useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback } from './hooks.js';
import htm from './htm.js';
const html = htm.bind(h);
export { h, html, render, Fragment, useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback };
