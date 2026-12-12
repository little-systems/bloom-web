import { ArrowUpRight } from "lucide-react";
import { BLOOM_PLATFORMS, type BloomPlatformId } from "../lib/platforms";

interface BloomFamilyProps {
	active?: BloomPlatformId;
	accentColor?: string;
}

export default function BloomFamily({ active = "windows", accentColor }: BloomFamilyProps) {
	return (
		<section className="bloom-family" aria-label="Meet the Bloom family">
			<span className="bloom-family-title">Meet the Bloom family</span>
			<div className="bloom-family-links">
				{BLOOM_PLATFORMS.map((platform) => {
					const isActive = platform.id === active;
					const content = (
						<>
							{platform.label}
							{isActive ? (
								<span className="bloom-family-here">you're here</span>
							) : (
								<ArrowUpRight size={10} aria-hidden="true" />
							)}
						</>
					);
					return isActive ? (
						<span
							key={platform.id}
							className="bloom-family-link is-current"
							aria-current="page"
							style={
								accentColor
									? {
											background: `${accentColor}1f`,
											borderColor: `${accentColor}40`
										}
									: undefined
							}
						>
							{content}
						</span>
					) : (
						<a
							key={platform.id}
							className="bloom-family-link"
							href={platform.url}
							target="_blank"
							rel="noopener noreferrer"
						>
							{content}
						</a>
					);
				})}
			</div>
		</section>
	);
}
