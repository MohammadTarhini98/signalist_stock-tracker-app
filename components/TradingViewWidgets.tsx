'use client'

import { memo } from "react";
import useTradingViewWidget from "@/hooks/useTradingViewWidget";
import { cn } from "@/lib/utils";

type TradingViewWidgetProps = {
    /** Optional heading shown above the widget */
    title?: string;
    /** TradingView embed script URL, e.g. https://s3.tradingview.com/external-embedding/embed-widget-market-overview.js */
    scriptUrl: string;
    /** Widget config, serialised into the embed script */
    config: Record<string, unknown>;
    /** Widget height in px */
    height?: number;
    className?: string;
};

const TradingViewWidget = ({ title, scriptUrl, config, height = 600, className }: TradingViewWidgetProps) => {
    const containerRef = useTradingViewWidget(scriptUrl, config, height);

    return (
        <div className="w-full">
            {title && <h3 className="font-semibold text-2xl text-gray-100 mb-5">{title}</h3>}
            <div className={cn("tradingview-widget-container", className)} ref={containerRef} />
        </div>
    );
};

export default memo(TradingViewWidget);
