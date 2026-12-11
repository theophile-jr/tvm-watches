// ponytail: this Worker only forwards tvmparis.fr to the Pages project, which
// redeploys on every commit to main. It exists because the API login used to
// set this up cannot create the DNS record a Pages custom domain needs.
// Upgrade path: attach tvmparis.fr to the Pages project in the Cloudflare
// dashboard (Workers & Pages > tvm-watches > Custom domains), then delete this.
export default {
  fetch(request) {
    const url = new URL(request.url);
    url.hostname = "tvm-watches.pages.dev";
    return fetch(new Request(url, request));
  },
};
