/** OIDC/OAuth2 readiness: metadata only; full AS flows are future work. */
const v1OAuth = async (app, opts) => {
    app.get('/metadata', async () => ({
        success: true,
        data: {
            issuer: opts.issuer,
            authorization_endpoint: `${opts.issuer}/api/v1/oauth/authorize`,
            token_endpoint: `${opts.issuer}/api/v1/oauth/token`,
            grant_types_supported: ['authorization_code', 'refresh_token'],
            response_types_supported: ['code'],
            scopes_supported: ['openid', 'profile', 'email'],
            claims_supported: ['sub', 'email', 'email_verified'],
            note: 'Scaffold only — authorization server not fully implemented.',
        },
    }));
};
export default v1OAuth;
//# sourceMappingURL=oauth.js.map