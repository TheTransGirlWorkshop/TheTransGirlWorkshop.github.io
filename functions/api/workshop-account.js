import {account,configuredFetcher,siteOrigin} from '../_shared/workshop-account.mjs';
export const onRequest=({request,env})=>account(request,configuredFetcher(env),siteOrigin(env));
