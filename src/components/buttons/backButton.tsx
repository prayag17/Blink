import { Button } from "@/components/ui/button";
import { useRouter } from "@tanstack/react-router";
import React from "react";

export default function BackButton() {
	const { history } = useRouter();
	const handleClick = () => {
		history.back();
	};

	return (
		<Button variant="ghost" size="icon-round"
			onClick={handleClick}
			disabled={history.length === 0}
			aria-label="Back"
		>
			<span className="material-symbols-rounded">arrow_back</span>
		</Button>
	);
}