export default function Pricing() {
  const plans = [
    {
      name: "Free",
      price: "$0/mo",
      description: "Get a feel of our platform before paying anything.",
      features: [
        "Application Manager (unlimited)",
        "Up to 5 ECs and Awards",
        "20 Extracurriculars shown",
        "3 College Counselor messages/month",
        "View AI features (usage limited)",
      ],
      cta: "Try for free",
    },
    {
      name: "Pro",
      price: "$14.99/mo",
      description: "Get the full experience and transform your college app.",
      features: [
        "Unlimited AI Feedback",
        "Unlimited Application Manager",
        "Unlimited Extracurriculars",
        "Unlimited College Counselor messages",
        "Full access to all AI features",
      ],
      cta: "Purchase now",
    },
  ];

  return (
    <section id="pricing" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4">
        <h2 className="text-3xl font-semibold text-gray-900 text-center mb-12">
          Choose Your Plan
        </h2>
        <div className="grid md:grid-cols-2 gap-8">
          {plans.map((plan, i) => (
            <div
              key={i}
              className={`border rounded-xl p-6 flex flex-col justify-between ${
                i === 1 ? "border-blue-500 shadow-lg" : "border-gray-200"
              }`}
            >
              <div>
                <h3 className="text-xl font-semibold text-gray-900">{plan.name}</h3>
                <p className="text-3xl font-bold text-gray-900 mt-2">{plan.price}</p>
                <p className="text-gray-600 mt-2">{plan.description}</p>
                <ul className="mt-4 space-y-2 text-gray-700">
                  {plan.features.map((f, idx) => (
                    <li key={idx} className="flex items-start">
                      <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2 mr-2"></span>
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
              <a
                href="/signup"
                className={`mt-6 py-2 px-4 rounded text-center font-medium ${
                  i === 1
                    ? "bg-blue-600 text-white hover:bg-blue-700"
                    : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                }`}
              >
                {plan.cta}
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
