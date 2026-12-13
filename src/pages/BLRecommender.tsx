import { useNavigate } from 'react-router-dom';
import { Bot, Film, MessageCircle, Send, Star } from 'lucide-react';
import Layout from '../components/Layout';
import { Button } from '../components/ui';

export default function BLRecommender() {
  const navigate = useNavigate();

  return (
    <Layout>
      <div className="max-w-3xl mx-auto h-[calc(100dvh-9rem)] md:h-[calc(100dvh-5rem)] flex flex-col bg-white border border-gray-200 rounded-xl overflow-hidden">
        {/* Chat Header */}
        <header className="px-4 py-3 border-b border-gray-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-rose-tint text-rose flex items-center justify-center shrink-0">
              <Bot size={20} />
            </div>
            <div>
              <h1 className="text-base font-bold text-gray-900 leading-tight">
                BLVerse AI Chat
              </h1>
              <p className="text-xs text-gray-500">Coming soon</p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-md bg-gray-100 text-gray-700 text-xs font-medium">
            In development
          </span>
        </header>

        {/* Conversation Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-gray-50">
          <div className="flex justify-start">
            <div className="max-w-md bg-white border border-gray-200 rounded-2xl rounded-tl-sm px-4 py-3 space-y-2">
              <p className="text-base text-gray-900 leading-relaxed">
                AI drama chat is coming soon. It will suggest BL and danmei shows based on your
                favorite countries, tropes, and mood.
              </p>
              <p className="text-xs text-gray-500">BLVerse Assistant</p>
            </div>
          </div>

          <div className="flex justify-start">
            <div className="max-w-md bg-white border border-gray-200 rounded-2xl rounded-tl-sm px-4 py-3.5 space-y-3">
              <p className="text-sm font-semibold text-gray-900">
                While AI chat is being built, you can explore recs here:
              </p>
              <div className="flex flex-col gap-2">
                <Button variant="outline" size="sm" fullWidth onClick={() => navigate('/bldb')}>
                  <Film size={15} /> Search Drama Database
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  fullWidth
                  onClick={() => navigate('/editors-picks')}
                >
                  <Star size={15} /> Browse Editor&apos;s Picks
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  fullWidth
                  onClick={() => navigate('/community?category=rec')}
                >
                  <MessageCircle size={15} /> Ask Fans in Community
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Disabled Chat Input Bar */}
        <div className="p-3 border-t border-gray-200 bg-white flex items-center gap-2 shrink-0">
          <label htmlFor="ai-chat-placeholder" className="sr-only">
            Message AI assistant (coming soon)
          </label>
          <input
            id="ai-chat-placeholder"
            type="text"
            disabled
            placeholder="AI recommendations coming soon..."
            className="flex-1 min-h-[44px] px-3.5 py-2 text-base rounded-lg border border-gray-200 bg-gray-50 text-gray-500 cursor-not-allowed"
          />
          <Button variant="primary" size="sm" disabled aria-label="Send message (disabled)">
            <Send size={16} />
          </Button>
        </div>
      </div>
    </Layout>
  );
}
