import {account,configuredFetcher,siteOrigin,ORIGIN} from '../_shared/workshop-account.mjs';

export const onRequest=({request,env})=>{
    const production=new URL(request.url).origin===ORIGIN;
    const effectiveEnv=production?{
        ...env,
        TGW_PREVIEW_ORIGIN:'',
        TGW_PRICING_API:'https://tgw-nexus.tiesrcool.workers.dev',
        TGW_STAGING_TOKEN:''
    }:env;

    return account(
        request,
        configuredFetcher(effectiveEnv),
        production?ORIGIN:siteOrigin(effectiveEnv)
    );
};