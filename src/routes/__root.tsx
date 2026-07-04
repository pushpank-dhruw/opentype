import { createRootRoute, Outlet } from "@tanstack/react-router";
import { useEffect } from "react";

import { useSettings } from "@/lib/settings";

export const Route = createRootRoute({
	component: RootLayout,
});

function RootLayout() {
	const { theme } = useSettings();

	useEffect(() => {
		const media = window.matchMedia("(prefers-color-scheme: dark)");
		const apply = () => {
			const dark = theme === "dark" || (theme === "system" && media.matches);
			document.documentElement.classList.toggle("dark", dark);
		};
		apply();
		media.addEventListener("change", apply);
		return () => media.removeEventListener("change", apply);
	}, [theme]);

	return (
		<div className="min-h-dvh bg-canvas text-ink antialiased dark:bg-canvas-dark dark:text-ink-dark">
			<Outlet />
		</div>
	);
}
