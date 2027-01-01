"use client";

import { useEffect, useState } from "react";
import { redirectToAuth } from "supertokens-auth-react";
import { canHandleRoute, getRoutingComponent } from "supertokens-auth-react/ui";
import { EmailPasswordPreBuiltUI } from "supertokens-auth-react/recipe/emailpassword/prebuiltui";
import { ThirdPartyPreBuiltUI } from "supertokens-auth-react/recipe/thirdparty/prebuiltui";
import { ErrorBoundary } from "react-error-boundary";

function AuthErrorFallback({ error, resetErrorBoundary }: any) {
    return (
        <main id="main" className="flex flex-col items-center justify-center min-h-dvh bg-canvas text-text-heading p-4">
            <div className="max-w-md w-full border border-destructive/40 rounded-lg p-6 bg-destructive/10">
                <h1 className="text-xl font-medium mb-4 text-destructive">Sign-in is unavailable</h1>
                <p className="text-sm text-text-body mb-4">
                    Sign-in is unavailable right now. Try again in a few minutes.
                </p>
                <div className="bg-raised p-2 rounded text-xs mb-6 overflow-x-auto text-text-body font-mono">
                    {error.message}
                </div>
                <button
                    onClick={resetErrorBoundary}
                    className="w-full bg-primary text-primary-foreground font-medium py-2 px-4 rounded hover:bg-primary/90 transition-colors"
                >
                    Retry
                </button>
            </div>
        </main>
    );
}

export default function Auth() {
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        if (canHandleRoute([EmailPasswordPreBuiltUI, ThirdPartyPreBuiltUI])) {
            setLoaded(true);
        } else {
            redirectToAuth();
        }
    }, []);

    if (loaded) {
        return (
            <ErrorBoundary FallbackComponent={AuthErrorFallback}>
                {getRoutingComponent([EmailPasswordPreBuiltUI, ThirdPartyPreBuiltUI])}
            </ErrorBoundary>
        );
    }

    return null;
}
