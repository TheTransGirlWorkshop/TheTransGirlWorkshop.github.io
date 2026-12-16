import {ownerEndpoint} from '../_shared/owner-auth.mjs';
export function onRequest({request,env}){return ownerEndpoint(request,env)}
