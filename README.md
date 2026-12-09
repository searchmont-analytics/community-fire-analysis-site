# Community Fire Analysis

Source for [community-fire-analysis.com](https://community-fire-analysis.com/): wildfire risk and rural
water supply analysis for small communities, built around three Searchmont, Ontario case studies.

- **FireSmart LiDAR neighbourhood assessment**: 603 houses scored against the Home Ignition Zone from
  the 2024 Ontario LiDAR lift. Demo map and code:
  [smt-firesmart-assessment-lidar](https://github.com/searchmont-analytics/smt-firesmart-assessment-lidar).
- **Crossover days near Searchmont**: 65 fire seasons of noon fire-weather observations from six CWFIS
  stations, counting the days temperature met or passed humidity. Live story and code:
  [cross-over-visuals](https://github.com/searchmont-analytics/cross-over-visuals). The charts in the
  site's fire-weather section use the story's published figures, typed into `js/site.js`.
- **Searchmont water source evaluation atlas**: every building routed by road to water, with clusters
  that could share a cistern. Live atlas and code:
  [smt_water_sources](https://github.com/searchmont-analytics/smt_water_sources).

The maps themselves stay in those repositories; this site links to them.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The whole site, one page |
| `css/styles.css` | Styles, light and dark themes |
| `js/site.js` | Charts, atlas step tabs, the ember explainer loop, contact form (mailto only) |
| `img/` | Screenshots of the two maps and two photos |
| `CNAME` | Custom domain for GitHub Pages |

No build step and no dependencies. Bump the `?v=` on the CSS and JS links in `index.html` whenever
those files change, so browsers don't pair a new page with old cached files.

## Preview locally

```powershell
python -m http.server 8141
```

Then open http://localhost:8141.

## Publish on GitHub Pages

1. In the repository on GitHub: **Settings → Pages → Build and deployment**, choose
   **Deploy from a branch**, branch `main`, folder `/ (root)`.
2. Under **Custom domain**, enter `community-fire-analysis.com` (the `CNAME` file already holds it).
3. At the domain registrar, add these DNS records:

   | Type | Name | Value |
   | --- | --- | --- |
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |
   | CNAME | `www` | `searchmont-analytics.github.io` |

4. Once the DNS check passes, tick **Enforce HTTPS**.

## Before going live

- The contact form and "Email us" button use the address in `#mailLink` in `index.html`. Change it
  there if the site gets its own address (the form reads it from that link).
- No analytics are included, and the footer says the site does not track visitors. If you add
  Cloudflare Web Analytics, create a token for this domain and update the privacy line.
