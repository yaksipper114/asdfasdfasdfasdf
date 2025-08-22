export default function HowItWorks() {
  const steps = [
    {
      title: "Choose Your College/Prompt",
      text: "Select your target college and essay prompt to get started.",
      img: "/images/choose-college.png",
    },
    {
      title: "Get Your Story",
      text: "AI-powered questions help you craft your unique narrative.",
      img: "/images/get-story.png",
    },
    {
      title: "Feedback As You Go",
      text: "Real-time AI feedback helps perfect your essay.",
      img: "/images/feedback.png",
    },
  ];

  return (
    <section id="how" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4">
        <h2 className="text-3xl font-semibold text-gray-900 text-center mb-12">
          See Your Essays Transform
        </h2>
        <div className="grid md:grid-cols-3 gap-10">
          {steps.map((s, i) => (
            <div key={i} className="text-center">
              <img src={s.img} alt={s.title} className="mx-auto mb-6 w-48 h-auto" />
              <h3 className="text-xl font-medium text-gray-900">{s.title}</h3>
              <p className="text-gray-600 mt-2">{s.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
