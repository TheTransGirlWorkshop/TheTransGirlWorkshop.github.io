export function requestEnvironment(request, env) {
    if (new URL(request.url).origin !== 'https://thetransgirlworkshop.com') {
        return env;
    }

    return {
        ...env,
        TGW_PREVIEW_ORIGIN: '',
        TGW_PRICING_API: 'https://tgw-nexus.tiesrcool.workers.dev',
        TGW_STAGING_TOKEN: ''
    };
}