# OptiPress — SEO, GEO, AEO & Google Ads Integration Guide

This guide details how to configure clean URL slugs for hosting platforms, inject production Google AdSense scripts, and optimize meta configurations.

---

## 1. Single Page Application (SPA) Routing & Hosting Configuration

Because we use clean URL path slugs (e.g. `/image-compressor`) instead of hashes, direct visits or hard browser reloads on those URLs require the hosting server to route requests back to `index.html`. 

Here are the configuration files for popular hosting platforms:

### A. Firebase Hosting (`firebase.json`)
Add a rewrite rule inside the `hosting` section:
```json
{
  "hosting": {
    "public": "dist",
    "ignore": [
      "firebase.json",
      "**/.*",
      "**/node_modules/**"
    ],
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ]
  }
}
```

### B. Netlify (`public/_redirects` or `dist/_redirects`)
Create a file named `_redirects` inside your build target folder with the following single line:
```text
/*    /index.html   200
```

### C. Vercel (`vercel.json`)
Add rewrite routing blocks in your configuration root:
```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

### D. Nginx Server Block
Inside your `server` configuration, direct all missing requests to `index.html`:
```nginx
location / {
    root   /usr/share/nginx/html;
    index  index.html index.htm;
    try_files $uri $uri/ /index.html;
}
```

---

## 2. Google AdSense Integration

In React, integrating Google AdSense requires placing the script tag in the HTML header and initializing ads dynamically when components mount.

### Step 1: Inject the global AdSense script in `index.html`
Place this script block inside the `<head>` tag:
```html
<!-- Replace CLIENT-ID with your actual publisher ID (e.g., ca-pub-XXXXXXXXXXXXXXXX) -->
<script 
  async 
  src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX"
  crossorigin="anonymous">
</script>
```

### Step 2: Implement the Ad component in React
Replace our `AdSlot.tsx` container or create an `ActiveAd.tsx` component that pushes ads on mount:
```tsx
import React, { useEffect } from 'react';

interface ActiveAdProps {
  client: string; // ca-pub-XXXXXXXXXXXXXXXX
  slot: string;   // Slot ID from AdSense dashboard
  format?: 'auto' | 'fluid' | 'rectangle';
  style?: React.CSSProperties;
}

export const ActiveAd: React.FC<ActiveAdProps> = ({ client, slot, format = 'auto', style }) => {
  useEffect(() => {
    try {
      // Push the ad unit to load from Google servers
      ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
    } catch (e) {
      console.error('AdSense load error:', e);
    }
  }, []);

  return (
    <div style={{ margin: '1.5rem 0', display: 'flex', justifyContent: 'center' }}>
      <ins 
        className="adsbygoogle"
        style={style || { display: 'block' }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive="true">
      </ins>
    </div>
  );
};
```

---

## 3. SEO, GEO, and AEO Optimization

### A. Title & Meta Tags
We configured `App.tsx` to automatically update the document metadata dynamically on page changes:
*   **Homepage `/`**: Focuses on suite keywords (*"Secure local web tools"*, *"Privacy-first utility suite"*).
*   **Compressor `/image-compressor`**: Optimizes for compression utility keywords (*"Bulk image optimizer"*, *"Compress PNG without quality loss"*).

### B. Schema.org JSON-LD Injections
The app automatically injects structured JSON-LD data scripts on mounting:
*   Signals to search crawlers (SEO) and LLM engines (GEO) that the page contains a local `SoftwareApplication` program that processes files client-side.
*   Enables search engines to display "Software App" rich snippets directly in standard result cards.

### C. Generative Engine (GEO) Alignment
To remain highly visible in Perplexity, Gemini, and ChatGPT search citations:
*   Keep the **"100% Client-Side"** tag prominent. Generative engines frequently crawl for safety and speed terms (e.g. *"secure browser compressor"*).
*   Keep the structured explanation section on howCanvas handles data offline readable. LLMs prefer indexing plain-text statements to explain to users.
