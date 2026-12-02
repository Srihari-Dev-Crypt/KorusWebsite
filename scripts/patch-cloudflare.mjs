import {readFileSync,writeFileSync} from 'node:fs';
const path='node_modules/@opennextjs/aws/dist/overrides/converters/edge.js';
const source=readFileSync(path,'utf8');
if(!source.includes('import cookieParser from "cookie";') && !source.includes('import * as cookieParser from "cookie";')) throw new Error('Review OpenNext cookie patch for this adapter version.');
writeFileSync(path,source.replace('import cookieParser from "cookie";','import * as cookieParser from "cookie";'));
