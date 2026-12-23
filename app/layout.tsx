import "./style.css";
import "leaflet/dist/leaflet.css";
export const metadata = {
  title: "ExploreNusa | Journeys across Indonesia",
  description: "Explore Indonesian islands, save places and budget a day-by-day itinerary.",
  openGraph: {
    title: "ExploreNusa",
    description: "Discover Indonesia. Plan Meaningful Journeys.",
    type: "website",
  },
};
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
