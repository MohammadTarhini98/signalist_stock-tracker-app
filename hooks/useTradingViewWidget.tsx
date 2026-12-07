'use client'

import { useEffect, useRef } from "react";

/**
 * Injects a TradingView embed script into a container div.
 *
 * TradingView widgets are configured by a JSON body inside the <script> tag,
 * so the script must be created at runtime (it cannot be rendered by React).
 * The config is serialised once per change, so passing a new object literal
 * on each render does not reload the widget.
 */
const useTradingViewWidget = (
    scriptUrl: string,
    config: Record<string, unknown>,
    height = 600,
) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const configJson = JSON.stringify(config);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        // Defer injection by a tick: React Strict Mode (dev) mounts, unmounts and
        // remounts synchronously. Without the delay the first script would run
        // against a container that was already emptied and throw.
        const timer = window.setTimeout(() => {
            container.innerHTML = `<div class="tradingview-widget-container__widget" style="width: 100%; height: ${height}px;"></div>`;

            const script = document.createElement("script");
            script.src = scriptUrl;
            script.async = true;
            script.type = "text/javascript";
            script.innerHTML = configJson;
            container.appendChild(script);
        }, 0);

        return () => {
            window.clearTimeout(timer);
            // Removing the nodes also tears down the widget's iframe.
            container.innerHTML = "";
        };
    }, [scriptUrl, configJson, height]);

    return containerRef;
};

export default useTradingViewWidget;
