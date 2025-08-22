import { AcademicCapIcon, PencilSquareIcon, ChatBubbleLeftRightIcon } from "@heroicons/react/24/outline";

export default function Features() {
  const features = [
    {
      icon: AcademicCapIcon,
      title: "Extracurriculars & Awards Builder",
      text: "AI-powered review to make your personal story shine.",
    },
    {
      icon: ChatBubbleLeftRightIcon,
      title: "College Counselor",
      text: "Get personalized guidance from our AI counselor.",
    },
    {
      icon: PencilSquareIcon,
      title: "Opportunities Discovery",
      text: "Find and track activities that make your application stand out.",
    },
  ];

  return (
    <section className="py-20 bg-blue-50">
      <div className="max-w-7xl mx-auto px-4">
        <h2 className="text-3xl font-semibold text-gray-900 text-center mb-12">
          Everything You Need to Succeed
        </h2>
        <div className="grid md:grid-cols-3 gap-8">
          {features.map((f, i) => (
            <div key={i} className="bg-white rounded-xl shadow p-6 text-center">
              <f.icon className="w-10 h-10 text-blue-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900">{f.title}</h3>
              <p className="text-gray-600 mt-2">{f.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
