import React from 'react';

import Portfolio from '@/components/folio/Portfolio';

export const revalidate = 86400;
export default function Page(): React.JSX.Element {
    return <Portfolio />;
}
