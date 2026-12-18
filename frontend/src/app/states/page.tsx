import Link from "next/link";
import JsonLd from "../components/JsonLd";

export default function StatesDirectoryPage() {
  const states = [
    { name: "Maharashtra", slug: "maharashtra", count: "1,840+ Institutes", hubs: "Mumbai, Pune, Nagpur, Nashik" },
    { name: "Karnataka", slug: "karnataka", count: "1,420+ Institutes", hubs: "Bangalore, Mysuru, Mangalore" },
    { name: "Delhi NCR", slug: "delhi-ncr", count: "1,180+ Institutes", hubs: "New Delhi, Noida, Gurugram" },
    { name: "Tamil Nadu", slug: "tamil-nadu", count: "1,290+ Institutes", hubs: "Chennai, Coimbatore, Madurai" },
    { name: "Uttarakhand", slug: "uttarakhand", count: "640+ Institutes", hubs: "Dehradun, Mussoorie, Roorkee" },
    { name: "Uttar Pradesh", slug: "uttar-pradesh", count: "1,950+ Institutes", hubs: "Lucknow, Greater Noida, Kanpur" },
    { name: "Telangana", slug: "telangana", count: "890+ Institutes", hubs: "Hyderabad, Warangal" },
    { name: "West Bengal", slug: "west-bengal", count: "760+ Institutes", hubs: "Kolkata, Durgapur, Siliguri" },
    { name: "Rajasthan", slug: "rajasthan", count: "820+ Institutes", hubs: "Jaipur, Kota, Jodhpur" },
    { name: "Gujarat", slug: "gujarat", count: "740+ Institutes", hubs: "Ahmedabad, Surat, Vadodara" },
    { name: "Madhya Pradesh", slug: "madhya-pradesh", count: "680+ Institutes", hubs: "Indore, Bhopal, Gwalior" },
    { name: "Kerala", slug: "kerala", count: "610+ Institutes", hubs: "Kochi, Thiruvananthapuram, Kozhikode" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-12">
      <JsonLd
        pageSchema={{
          type: "CollectionPage",
          name: "All-India States & UTs Education Directory | ProEduServ",
          url: "/states",
          description: "Explore premier boarding schools, MBA faculties, and engineering colleges across Indian states and union territories.",
        }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "States Directory", url: "/states" },
        ]}
        items={states.map((s) => ({
          name: s.name,
          url: `/states/${s.slug}`,
          description: `${s.count} across ${s.hubs}`,
          addressRegion: s.name,
        }))}
      />
      <div className="mb-10">
        <span className="text-xs font-bold text-secondary uppercase tracking-wider block mb-2">
          Academic Geography
        </span>
        <h1 className="font-serif text-3xl md:text-5xl text-primary font-bold">
          All-India States &amp; UTs Directory
        </h1>
        <p className="text-sm md:text-base text-on-surface-variant mt-2 max-w-2xl">
          Explore premier boarding schools, NIRF-accredited MBA faculties, and AICTE-approved engineering universities across India.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {states.map((st) => (
          <Link
            key={st.slug}
            href={`/states/${st.slug}`}
            className="group bg-surface-container-lowest p-6 rounded-[22px] shadow-sm hover:shadow-lg transition-all border border-primary-container/10 flex flex-col justify-between h-48 hover:-translate-y-1"
          >
            <div className="flex justify-between items-start">
              <h2 className="font-serif text-xl font-bold text-primary group-hover:text-secondary transition-colors">
                {st.name}
              </h2>
              <span className="material-symbols-outlined text-secondary text-lg group-hover:translate-x-1 transition-transform">
                arrow_forward
              </span>
            </div>
            <div>
              <span className="inline-block px-3 py-1 bg-surface-container rounded-lg text-primary text-xs font-bold">
                {st.count}
              </span>
              <p className="text-xs text-on-surface-variant mt-2 font-medium">{st.hubs}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
