import proxy from "express-http-proxy"

export const proxyWithHeader = (serviceUrl, pathPrefix = "") => {
    return proxy(serviceUrl, {
        parseReqBody: false,
        ...(pathPrefix ? {
            proxyReqPathResolver: (req) => `${pathPrefix}${req.url}`
        } : {}),
        proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
            if (srcReq.user) {
                proxyReqOpts.headers["x-user-id"] = srcReq.user.userId
                if (srcReq.user.tenantId) {
                    proxyReqOpts.headers["x-tenant-id"] = srcReq.user.tenantId
                }
                if (srcReq.user.role) {
                    proxyReqOpts.headers["x-user-role"] = srcReq.user.role
                }
                if (Array.isArray(srcReq.user.permissions)) {
                    proxyReqOpts.headers["x-user-permissions"] = JSON.stringify(srcReq.user.permissions)
                }
            }
            return proxyReqOpts
        }
    })
}