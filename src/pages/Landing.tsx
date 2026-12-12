import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Heart } from "lucide-react";

const images = [
  "https://i.pinimg.com/1200x/e2/08/42/e20842d7baa2547d51d31a16d6a11000.jpg",
  "https://i.pinimg.com/736x/40/67/f7/4067f7b8a5ad4e987503473b1bccd4b1.jpg",
  "https://i.pinimg.com/736x/ea/e5/ac/eae5acc2475055e8ea296bfe94e23d81.jpg",
  "https://i.pinimg.com/736x/1c/25/cf/1c25cf565be31a89cda696a4a4b2f2d9.jpg",
  "https://i.pinimg.com/1200x/dc/29/83/dc2983284a2198c02233ec3b7b8152da.jpg"
];

const FLOATING_HEARTS = Array.from({ length: 20 }, (_, i) => ({
  left: `${(i * 37 + 13) % 95}%`,
  top: `${(i * 53 + 7) % 92}%`,
  delay: `${(i % 5) * 0.9}s`,
  duration: `${5 + (i % 5)}s`,
  size: 20 + (i % 4) * 5,
}));

export default function Landing() {
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);

  // Cycle backgrounds
  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((i) => (i + 1) % images.length);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen relative overflow-hidden">

      {/* BACKGROUND SLIDESHOW */}
      <div className="absolute inset-0 z-0">
        {images.map((img, i) => (
          <div
            key={i}
            className={`absolute inset-0 transition-opacity duration-[2000ms] ease-in-out
              ${i === index ? "opacity-100" : "opacity-0"}`}
            style={{
              backgroundImage: `url(${img})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
        ))}
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      </div>

      {/* FLOATING HEARTS */}
      <div className="absolute inset-0 overflow-hidden z-10">
        {FLOATING_HEARTS.map((h, i) => (
          <div
            key={i}
            className="absolute animate-float"
            style={{
              left: h.left,
              top: h.top,
              animationDelay: h.delay,
              animationDuration: h.duration,
            }}
          >
            <Heart
              size={h.size}
              className="text-white opacity-30"
              fill="currentColor"
            />
          </div>
        ))}
      </div>

      {/* MAIN CONTENT */}
      <div className="relative z-20 container mx-auto px-4 min-h-screen flex items-center">
        <div className="w-full grid md:grid-cols-2 gap-12 items-center text-white">
          <div className="space-y-6 text-center md:text-left">
            <h1 className="text-7xl md:text-8xl font-bold bg-gradient-to-r from-pink-400 via-purple-400 to-blue-400 bg-clip-text text-transparent">
              BLVerse
            </h1>
            <p className="text-2xl md:text-3xl font-semibold">
              Your ultimate BL universe
            </p>
            <p className="text-lg max-w-md text-gray-200">
              Discover dramas. Read fanfics. Follow ships. Join the fandom.
              BLVerse is where your obsession finally feels at home.
            </p>
          </div>

          <div className="flex flex-col gap-4 max-w-md mx-auto w-full">
            <button
              onClick={() => navigate("/login")}
              className="w-full py-4 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full text-lg font-semibold shadow-xl hover:scale-105 transition"
            >
              Login
            </button>
            <button
              onClick={() => navigate("/signup")}
              className="w-full py-4 bg-gradient-to-r from-blue-500 to-teal-500 rounded-full text-lg font-semibold shadow-xl hover:scale-105 transition"
            >
              Sign Up
            </button>
          </div>
        </div>
      </div>

      {/* FLOAT ANIMATION */}
      <style>{`
        @keyframes float {
          0%, 100% {
            transform: translateY(0) translateX(0);
          }
          25% { transform: translateY(-20px) translateX(10px); }
          50% { transform: translateY(-10px) translateX(-10px); }
          75% { transform: translateY(-30px) translateX(5px); }
        }

        .animate-float {
          animation: float linear infinite;
        }
      `}</style>
    </div>
  );
}
