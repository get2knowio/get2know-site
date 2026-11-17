/* THIS FILE WAS GENERATED FOR PAYLOAD (spec 012) — standard admin layout. */
import config from '@payload-config';
import '@payloadcms/next/css';
import { handleServerFunctions, RootLayout } from '@payloadcms/next/layouts';
import type { ServerFunctionClient } from 'payload';
import React from 'react';

import { adminBrand, adminSans, adminSerif } from '../../components/admin/fonts';
import { importMap } from './admin/importMap.js';
import './custom.scss';

type Args = {
  children: React.ReactNode;
};

const serverFunction: ServerFunctionClient = async function (args) {
  'use server';
  return handleServerFunctions({
    ...args,
    config,
    importMap,
  });
};

/**
 * next/font exposes each admin typeface as a CSS variable on <html>
 * (components/admin/fonts.ts); custom.scss maps them onto Payload's own
 * `--font-body` / `--font-serif`. RootLayout owns <html>, so the classes go in
 * through its `htmlProps`.
 */
const fontClasses = [adminSans.variable, adminSerif.variable, adminBrand.variable].join(' ');

const Layout = ({ children }: Args) => (
  <RootLayout
    config={config}
    htmlProps={{ className: fontClasses }}
    importMap={importMap}
    serverFunction={serverFunction}
  >
    {children}
  </RootLayout>
);

export default Layout;
