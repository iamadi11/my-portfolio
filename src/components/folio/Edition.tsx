'use client';
import React, { useEffect, useState } from 'react';

import { normalizeAppearance, type Appearance } from '@/lib/appearance';

export default function Edition(): React.JSX.Element {
    const [theme, setTheme] = useState<Appearance>('system');
    useEffect(() => {
        try {
            setTheme(normalizeAppearance(localStorage.getItem('portfolio-theme')));
        } catch {}
    }, []);
    return (
        <label className="folio-edition">
            <span className="sr-only">Portfolio appearance</span>
            <select
                aria-label="Portfolio appearance"
                value={theme}
                onChange={(e) => {
                    const next = normalizeAppearance(e.target.value);
                    setTheme(next);
                    document.documentElement.dataset.portfolioTheme = next;
                    try {
                        localStorage.setItem('portfolio-theme', next);
                    } catch {}
                }}
            >
                <option value="system">◐ Auto</option>
                <option value="light">◯ Light</option>
                <option value="dark">● Dark</option>
            </select>
        </label>
    );
}
