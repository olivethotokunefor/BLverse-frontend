type MockProfile = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  bio: string;
  age?: number;
  country: string;
  favoriteDramas: string[];
  favoriteShips: string[];
  joinedDate: string;
  postsCount: number;
};

export type MockMessage = {
  id: string;
  chatId: string;
  senderId: string;
  content: string;
  type: 'text' | 'image' | 'emoji';
  createdAt: string;
};

export type MockConversation = {
  id: string;
  otherUser: Pick<MockProfile, 'id' | 'username' | 'displayName' | 'avatarUrl'>;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
};

export type MockUserSearchResult = Pick<MockProfile, 'id' | 'username' | 'displayName' | 'avatarUrl' | 'country'>;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const mockProfiles: MockProfile[] = [
  {
    id: '1',
    username: 'bl_lover',
    displayName: 'BL Lover',
    avatarUrl: null,
    coverUrl: null,
    bio: 'Living for soft boys, slow burn, and found family 💕',
    age: 24,
    country: 'Thailand',
    favoriteDramas: ['Bad Buddy', 'Semantic Error', 'Cherry Magic'],
    favoriteShips: ['PatPran', 'SangWoo × JaeYoung'],
    joinedDate: '2024-01-10T12:00:00.000Z',
    postsCount: 42,
  },
  {
    id: '2',
    username: 'softdramafan',
    displayName: 'Soft Drama Fan',
    avatarUrl: null,
    coverUrl: null,
    bio: 'Give me fluff, comfort, and playlists.',
    age: 21,
    country: 'Korea',
    favoriteDramas: ['Cherry Magic', 'Kieta Hatsukoi'],
    favoriteShips: ['Adachi × Kurosawa'],
    joinedDate: '2023-09-05T09:30:00.000Z',
    postsCount: 18,
  },
];

let mockMessages: MockMessage[] = [
  {
    id: 'm1',
    chatId: '2',
    senderId: '1',
    content: 'Have you watched the latest episode?',
    type: 'text',
    createdAt: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
  },
  {
    id: 'm2',
    chatId: '2',
    senderId: '2',
    content: 'Yes!! The rooftop scene destroyed me 😭',
    type: 'text',
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
  },
];

export const mockApi = {
  async getProfile(userId: string): Promise<MockProfile> {
    await delay(400);
    const profile = mockProfiles.find((p) => p.id === userId) ?? mockProfiles[0];
    return { ...profile };
  },

  async updateProfile(partial: Partial<MockProfile> & { id: string }): Promise<MockProfile> {
    await delay(400);
    const index = mockProfiles.findIndex((p) => p.id === partial.id);
    if (index === -1) {
      throw new Error('Profile not found');
    }
    mockProfiles[index] = { ...mockProfiles[index], ...partial };
    return { ...mockProfiles[index] };
  },

  async getMessagesList(currentUserId: string): Promise<MockConversation[]> {
    await delay(300);
    const conversations: MockConversation[] = mockProfiles
      .filter((p) => p.id !== currentUserId)
      .map((other) => {
        const messagesForChat = mockMessages
          .filter((m) => m.chatId === other.id)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        const last = messagesForChat[messagesForChat.length - 1];
        return {
          id: other.id,
          otherUser: {
            id: other.id,
            username: other.username,
            displayName: other.displayName,
            avatarUrl: other.avatarUrl,
          },
          lastMessage: last?.content ?? 'Start a new conversation ✨',
          lastMessageAt: last?.createdAt ?? new Date().toISOString(),
          unreadCount: 1,
        };
      });
    return conversations;
  },

  async getMessages(chatId: string): Promise<MockMessage[]> {
    await delay(300);
    return mockMessages
      .filter((m) => m.chatId === chatId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },

  async sendMessage(params: {
    chatId: string;
    senderId: string;
    content: string;
    type?: 'text' | 'image' | 'emoji';
  }): Promise<MockMessage> {
    await delay(150);
    const message: MockMessage = {
      id: `m${mockMessages.length + 1}`,
      chatId: params.chatId,
      senderId: params.senderId,
      content: params.content,
      type: params.type ?? 'text',
      createdAt: new Date().toISOString(),
    };
    mockMessages = [...mockMessages, message];
    return message;
  },

  async searchUsers(query: string): Promise<MockUserSearchResult[]> {
    await delay(250);
    const normalized = query.trim().toLowerCase();
    if (!normalized) return mockProfiles;
    return mockProfiles.filter((p) => {
      return (
        p.username.toLowerCase().includes(normalized) ||
        p.displayName.toLowerCase().includes(normalized) ||
        p.country.toLowerCase().includes(normalized)
      );
    });
  },
};

export type { MockProfile };

