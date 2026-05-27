/**
 * G3MX translation dictionaries. Lightweight key-value lookups keyed by
 * dotted strings. Extend per page/component as features land.
 *
 * Rule: every string the UI shows should be added in all three locales.
 * Missing keys fall back to English, then to the key itself.
 */

export type Locale = "en" | "zh-CN" | "zh-TW";

export const SUPPORTED_LOCALES: Locale[] = ["en", "zh-CN", "zh-TW"];

export const LOCALE_META: Record<
  Locale,
  { label: string; sub: string; badge: string }
> = {
  en: { label: "English", sub: "Default language", badge: "EN" },
  "zh-CN": { label: "中文 (简体)", sub: "Chinese — Simplified", badge: "简" },
  "zh-TW": { label: "中文 (繁體)", sub: "Chinese — Traditional", badge: "繁" },
};

type Dictionary = Record<string, string>;

const en: Dictionary = {
  // ── Hero
  "hero.badge": "G3MX is in open beta",
  "hero.line1": "Level up.",
  "hero.line2": "Trade accounts.",
  "hero.line3": "Top up cheaper.",
  "hero.description":
    "The gamified marketplace for boosting, account trading, and in-game top-ups. Pay with crypto or card. Verified boosters, escrow protection, and a leveling system that actually rewards you for showing up.",
  "hero.cta.browse": "Explore More",
  "hero.cta.sell": "Browse Now",
  "hero.supportedTitles": "Supported titles",

  // ── Sidebar
  "sidebar.home": "Home",
  "sidebar.boosts": "Boosts",
  "sidebar.account": "Account",
  "sidebar.topups": "Top-ups",
  "sidebar.settings": "Settings",
  "sidebar.profile": "Profile",
  "sidebar.orders": "Orders",
  "sidebar.listings": "Listings",
  "sidebar.comingSoon": "Coming soon",
  "sidebar.listService": "List Your Service",

  // ── Settings — section headers
  "settings.profile.title": "Profile",
  "settings.personalInfo.title": "Personal Information",
  "settings.preferences.title": "Preferences & Security",
  "settings.languages.title": "Language",
  "settings.languages.subtitle": "Choose your preferred language",
  "settings.security.title": "Security",
  "settings.security.subtitle":
    "Two-factor authentication and login protection",
  "settings.connected.title": "Connected accounts",
  "settings.connected.subtitle":
    "Link socials for verified trust and faster chat support",
  "settings.referral.title": "Referral link",
  "settings.referral.subtitle":
    "Earn XP and a cut of every friend's first boost",

  // ── Settings — common
  "settings.field.username": "Username",
  "settings.field.email": "Email Address",
  "settings.field.phone": "Phone Number",
  "settings.field.emailPlaceholder": "Add your email",
  "settings.field.phonePlaceholder": "Add your phone",
  "settings.action.edit": "Edit",
  "settings.action.save": "Save",
  "settings.action.cancel": "Cancel",
  "settings.action.saved": "Saved",
  "settings.action.notSet": "Not set",
  "settings.action.link": "Link",
  "settings.action.unlink": "Unlink",

  // ── Settings — Wallet Info
  "settings.wallet.title": "Wallet Info",
  "settings.wallet.baseAddress": "Base address",
  "settings.wallet.baseAddressTip":
    "Top-ups and withdrawals use this Base address.",
  "settings.wallet.noLinked": "No wallet linked",
  "settings.wallet.topUp": "Top Up",
  "settings.wallet.withdraw": "Withdraw",
  "settings.wallet.lifetimeStats": "Lifetime stats",
  "settings.wallet.lifetimeStatsSub":
    "On-chain totals across the Base network",
  "settings.wallet.totalToppedUp": "Total topped up",
  "settings.wallet.totalWithdrawn": "Total withdrawn",
  "settings.wallet.boostsPurchased": "Boosts purchased",
  "settings.wallet.earnedFromSales": "Earned from sales",
  "settings.wallet.recentActivity": "Recent activity",
  "settings.wallet.recentActivitySub":
    "Top-ups, withdrawals, and on-chain transfers",
  "settings.wallet.noTransactions": "No transactions yet",
  "settings.wallet.noTransactionsHelp":
    "Top up your wallet to start commissioning boosts. The full ledger ships with the next on-chain release.",

  // ── Settings — MFA callout
  "settings.mfa.title": "Enable Multi-factor Authentication",
  "settings.mfa.description":
    "Add an extra verification step to help secure your account. You can enable authenticator app, passkey, or another MFA method supported by this app.",
  "settings.mfa.enable": "Enable",
  "settings.mfa.active": "Active",
  "settings.mfa.heading": "Two-factor authentication",
  "settings.mfa.onText":
    "You'll be asked for a one-time code on new devices. Codes are sent to the phone or email above.",
  "settings.mfa.offText":
    "Adds a verification step on new device logins. Strongly recommended for accounts with active listings.",

  // ── Settings — language card row
  "settings.language.active": "Active",

  // ── Settings — connected accounts
  "settings.connected.x": "X",
  "settings.connected.discord": "Discord",
  "settings.connected.xPlaceholder": "Link your Twitter account",
  "settings.connected.discordPlaceholder": "Link your Discord account",
  "settings.connected.link": "Link",
  "settings.connected.unlink": "Unlink",
  "settings.connected.linkedAs": "Linked as @{username}",
  "settings.connected.notLinked": "Not linked yet",

  // ── Settings — referral
  "settings.referral.tagline": "Get your friends to join in and be a collector!",
  "settings.referral.totalInvited": "Total invited",
  "settings.referral.totalInvitedUser": "Total invited user",
  "settings.referral.xpEarned": "XP earned",

  // ── Account sub-tabs (top of /account/settings)
  "account.tab.orders": "Orders",
  "account.tab.listings": "Listings",
  "account.tab.wallet": "Wallet",
  "account.tab.settings": "Settings",

  // ── User menu (navbar wallet chip + dropdown)
  "userMenu.logout": "Logout",
  "userMenu.copy": "Copy",
  "userMenu.copied": "Copied",
  "userMenu.openInExplorer": "Open in explorer",
  "userMenu.topUp": "Top Up",
  "userMenu.withdraw": "Withdraw",
  "userMenu.referralLink": "Referral link",
  "userMenu.operative": "Operative",
  "userMenu.walletAddress": "Wallet address",
  "userMenu.totalInvited": "Total invited",
  "userMenu.xpEarned": "XP earned",
  "userMenu.referredByPrefix": "Referred by",
  "userMenu.referredBySuffix": " · bonus rewards on your first boost",
  "userMenu.referralTagline":
    "Get your friends to join — earn XP and a slice of their first boost.",

  // ── Boosts browse page (empty state)
  "boosts.empty.title": "No {gameName} boosts match these filters yet",
  "boosts.empty.descLadder":
    "Try widening your search, or be the first booster to list — your service shows up here immediately and gets a featured slot during open beta.",
  "boosts.empty.descNoLadder":
    "We just added this game to the catalog — no sellers have listed against it yet. Be the first and grab the featured slot during open beta.",
  "boosts.empty.reset": "Reset filters",
  "boosts.empty.viewGame": "View game details",
  "boosts.empty.listService": "List your service",
  "boosts.empty.thisGame": "this game",

  // ── Sidebar Boosts nested tree
  "sidebar.boosts.browse": "Browse",
  "sidebar.boosts.more": "more…",

  // ── Boosts Introduction page (the /boosts landing surface)
  "boostsIntro.eyebrow": "G3MX Boosts",
  "boostsIntro.title": "Skip the grind. Climb with verified pros.",
  "boostsIntro.subtitle":
    "On-chain escrow, instant matching, gamified XP rewards. Browse 39 supported titles and pay with crypto.",
  "boostsIntro.step1.title": "Pick your game",
  "boostsIntro.step1.body":
    "Choose from 39 titles across FPS, MOBA, Battle Royale, and more. Every game has dedicated boosters who specialize in it.",
  "boostsIntro.step2.title": "Match with a verified pro",
  "boostsIntro.step2.body":
    "Browse rating, response time, and reviews. Filter by rank range, region, or service type. Hit Buy when you find the right fit.",
  "boostsIntro.step3.title": "Pay with on-chain escrow",
  "boostsIntro.step3.body":
    "Your funds lock in our smart-contract vault until the booster delivers. 72h SLA, refund if missed, 1% platform fee.",
  "boostsIntro.cta.browse": "Browse boosts",
  "boostsIntro.cta.list": "List your service",
  "boostsIntro.stat.games": "Supported games",
  "boostsIntro.stat.escrow": "Escrow protection",
  "boostsIntro.stat.fee": "Platform fee",

  // ── Main Boosts page (the 39-game grid at /boosts/games)
  "boostsBrowse.title": "Browse by game",
  "boostsBrowse.subtitle":
    "{count} titles · pick a game to see live listings",
  "boostsBrowse.sort.label": "Sort by",
  "boostsBrowse.sort.priceAsc": "Price: Low to High",
  "boostsBrowse.sort.priceDesc": "Price: High to Low",
  "boostsBrowse.sort.popular": "Most popular",
  "boostsBrowse.sort.alphabetical": "A–Z",
  "boostsBrowse.card.fromPrice": "From ${price}",
  "boostsBrowse.card.listingCount": "{count} listings",
  "boostsBrowse.card.singleListing": "1 listing",
  "boostsBrowse.card.zeroListings": "Coming soon",
  "boostsBrowse.card.viewBoosts": "View boosts",
  "boostsBrowse.card.aria": "Browse {gameName} boosts",
  "boostsBrowse.search.placeholder": "Search games — Valorant, LoL, Genshin…",

  // ── Per-game boosts page (/boosts/games/[slug])
  "boostsGame.backToAll": "All games",
  "boostsGame.titleSuffix": "boosts",
  "boostsGame.subtitle": "{count} live listings",
  "boostsGame.subtitleSingle": "1 live listing",
  "boostsGame.empty.title": "No listings yet for {gameName}",
  "boostsGame.empty.body":
    "Be the first booster to publish for this game — your listing gets a featured slot during open beta.",
  "boostsGame.empty.list": "List your service",
  "boostsGame.empty.browse": "Browse other games",

  // ── Boost card (every listing tile)
  "boostCard.badge.hot": "Hot",
  "boostCard.badge.fast": "Fast",
  "boostCard.badge.topTier": "Top Tier",
  "boostCard.badge.verifiedPro": "Verified Pro",
  "boostCard.badge.new": "New",
  "boostCard.stockLeft": "{count} left",
  "boostCard.stockTitle": "Available booking slots",
  "boostCard.orders": "{count} orders",
  "boostCard.stat.eta": "ETA",
  "boostCard.stat.reply": "Reply",
  "boostCard.stat.mode": "Mode",
  "boostCard.stat.modePriority": "Priority",
  "boostCard.stat.modeStandard": "Standard",
  "boostCard.price.from": "From",
  "boostCard.chip.escrow": "Escrow",
  "boostCard.chip.escrowTitle": "72-hour escrow protection",
  "boostCard.chip.verified": "Verified",
  "boostCard.chip.verifiedTitle": "KYC-verified booster",
  "boostCard.chip.refund": "Refund",
  "boostCard.chip.refundTitle": "Auto-refund on SLA breach",
  "boostCard.cta.viewDetails": "View details",
  "boostCard.ariaView": "View {title}",

  // ── Seller wizard (listing creation flow)
  "sellerWizard.step.service": "Service",
  "sellerWizard.step.content": "Cover & description",
  "sellerWizard.step.pricing": "Pricing & SLA",
  "sellerWizard.step.options": "Options",
  "sellerWizard.step.review": "Review",
  "sellerWizard.nav.back": "Back",
  "sellerWizard.nav.next": "Next",
  "sellerWizard.nav.publishing": "Publishing…",
  "sellerWizard.nav.publish": "Publish listing",
  "sellerWizard.nav.stepProgress": "Step {current} of {total}",
};

const zhCN: Dictionary = {
  // ── Hero
  "hero.badge": "G3MX 公开测试中",
  "hero.line1": "升级。",
  "hero.line2": "交易账号。",
  "hero.line3": "更便宜的充值。",
  "hero.description":
    "为代练、账号交易和游戏内充值打造的游戏化市场。支持加密货币或银行卡付款。认证代练、托管保护，以及真正奖励你坚持游玩的等级系统。",
  "hero.cta.browse": "探索更多",
  "hero.cta.sell": "立即浏览",
  "hero.supportedTitles": "支持的游戏",

  // ── Sidebar
  "sidebar.home": "首页",
  "sidebar.boosts": "代练",
  "sidebar.account": "账号",
  "sidebar.topups": "充值",
  "sidebar.settings": "设置",
  "sidebar.profile": "个人资料",
  "sidebar.orders": "订单",
  "sidebar.listings": "商品",
  "sidebar.comingSoon": "即将推出",
  "sidebar.listService": "发布服务",

  // ── Settings — section headers
  "settings.profile.title": "个人资料",
  "settings.personalInfo.title": "个人信息",
  "settings.preferences.title": "偏好与安全",
  "settings.languages.title": "语言",
  "settings.languages.subtitle": "选择您的首选语言",
  "settings.security.title": "安全",
  "settings.security.subtitle": "双重身份验证与登录保护",
  "settings.connected.title": "已连接账号",
  "settings.connected.subtitle": "绑定社交账号以获得身份认证和更快的客服支持",
  "settings.referral.title": "邀请链接",
  "settings.referral.subtitle": "每位好友首次下单都能让你获得经验值和分成",

  // ── Settings — common
  "settings.field.username": "用户名",
  "settings.field.email": "电子邮箱",
  "settings.field.phone": "手机号码",
  "settings.field.emailPlaceholder": "添加您的邮箱",
  "settings.field.phonePlaceholder": "添加您的手机号",
  "settings.action.edit": "编辑",
  "settings.action.save": "保存",
  "settings.action.cancel": "取消",
  "settings.action.saved": "已保存",
  "settings.action.notSet": "未设置",
  "settings.action.link": "连接",
  "settings.action.unlink": "解除连接",

  // ── Settings — Wallet Info
  "settings.wallet.title": "钱包信息",
  "settings.wallet.baseAddress": "Base 地址",
  "settings.wallet.baseAddressTip": "充值与提现均使用此 Base 地址。",
  "settings.wallet.noLinked": "未绑定钱包",
  "settings.wallet.topUp": "充值",
  "settings.wallet.withdraw": "提现",
  "settings.wallet.lifetimeStats": "累计统计",
  "settings.wallet.lifetimeStatsSub": "Base 网络上的链上总览",
  "settings.wallet.totalToppedUp": "累计充值",
  "settings.wallet.totalWithdrawn": "累计提现",
  "settings.wallet.boostsPurchased": "购买的代练",
  "settings.wallet.earnedFromSales": "销售收入",
  "settings.wallet.recentActivity": "近期记录",
  "settings.wallet.recentActivitySub": "充值、提现与链上转账",
  "settings.wallet.noTransactions": "暂无交易记录",
  "settings.wallet.noTransactionsHelp":
    "充值后即可开始下单。完整账本将在下一次链上版本上线时同步。",

  // ── Settings — MFA callout
  "settings.mfa.title": "启用多重身份验证",
  "settings.mfa.description":
    "添加一层额外的验证步骤以保护您的账号。可以使用验证器应用、通行密钥或其他受支持的多重身份验证方式。",
  "settings.mfa.enable": "启用",
  "settings.mfa.active": "已启用",
  "settings.mfa.heading": "双重身份验证",
  "settings.mfa.onText": "在新设备登录时会要求一次性验证码,通过上方的手机或邮箱发送。",
  "settings.mfa.offText":
    "为新设备登录增加一层验证。强烈建议有正在销售的服务的账号开启。",

  // ── Settings — language card row
  "settings.language.active": "当前",

  // ── Settings — connected accounts
  "settings.connected.x": "X",
  "settings.connected.discord": "Discord",
  "settings.connected.xPlaceholder": "绑定您的 Twitter 账号",
  "settings.connected.discordPlaceholder": "绑定您的 Discord 账号",
  "settings.connected.link": "连接",
  "settings.connected.unlink": "解除连接",
  "settings.connected.linkedAs": "已连接为 @{username}",
  "settings.connected.notLinked": "尚未连接",

  // ── Settings — referral
  "settings.referral.tagline": "邀请好友一起加入,成为收藏家!",
  "settings.referral.totalInvited": "邀请总数",
  "settings.referral.totalInvitedUser": "已邀请用户",
  "settings.referral.xpEarned": "已获得经验值",

  // ── 账号子标签(/account/settings 顶部)
  "account.tab.orders": "订单",
  "account.tab.listings": "商品",
  "account.tab.wallet": "钱包",
  "account.tab.settings": "设置",

  // ── 用户菜单(导航栏钱包菜单)
  "userMenu.logout": "退出登录",
  "userMenu.copy": "复制",
  "userMenu.copied": "已复制",
  "userMenu.openInExplorer": "在浏览器中查看",
  "userMenu.topUp": "充值",
  "userMenu.withdraw": "提现",
  "userMenu.referralLink": "邀请链接",
  "userMenu.operative": "玩家",
  "userMenu.walletAddress": "钱包地址",
  "userMenu.totalInvited": "已邀请",
  "userMenu.xpEarned": "经验值",
  "userMenu.referredByPrefix": "邀请人",
  "userMenu.referredBySuffix": " · 首次下单可获额外奖励",
  "userMenu.referralTagline": "邀请好友加入 — 获得经验值和好友首次下单的分成。",

  // ── 代练浏览页(无结果状态)
  "sidebar.boosts.browse": "浏览",
  "sidebar.boosts.more": "更多…",
  "boostsIntro.eyebrow": "G3MX 代练",
  "boostsIntro.title": "跳过苦修,与认证高手一同上分",
  "boostsIntro.subtitle":
    "链上托管、即时匹配、游戏化经验奖励。支持 39 款热门游戏,加密货币付款。",
  "boostsIntro.step1.title": "选择你的游戏",
  "boostsIntro.step1.body":
    "从 39 款 FPS、MOBA、大逃杀等热门游戏中选择。每款游戏都有专属代练。",
  "boostsIntro.step2.title": "配对认证高手",
  "boostsIntro.step2.body":
    "浏览评分、响应时间和评价。按段位、地区或服务类型筛选。找到合适的直接下单。",
  "boostsIntro.step3.title": "链上托管付款",
  "boostsIntro.step3.body":
    "你的资金锁定在智能合约金库中,直到代练完成交付。72 小时 SLA、未完成可退款、1% 平台费。",
  "boostsIntro.cta.browse": "浏览代练",
  "boostsIntro.cta.list": "发布服务",
  "boostsIntro.stat.games": "支持游戏",
  "boostsIntro.stat.escrow": "托管保护",
  "boostsIntro.stat.fee": "平台费率",
  "boostsBrowse.title": "按游戏浏览",
  "boostsBrowse.subtitle": "{count} 款游戏 · 选择查看当前上架",
  "boostsBrowse.sort.label": "排序",
  "boostsBrowse.sort.priceAsc": "价格:从低到高",
  "boostsBrowse.sort.priceDesc": "价格:从高到低",
  "boostsBrowse.sort.popular": "最热门",
  "boostsBrowse.sort.alphabetical": "A–Z",
  "boostsBrowse.card.fromPrice": "起售 ${price}",
  "boostsBrowse.card.listingCount": "{count} 个挂单",
  "boostsBrowse.card.singleListing": "1 个挂单",
  "boostsBrowse.card.zeroListings": "即将上线",
  "boostsBrowse.card.viewBoosts": "查看代练",
  "boostsBrowse.card.aria": "浏览 {gameName} 代练",
  "boostsBrowse.search.placeholder": "搜索游戏 — 无畏契约、英雄联盟、原神…",
  "boostsGame.backToAll": "全部游戏",
  "boostsGame.titleSuffix": "代练",
  "boostsGame.subtitle": "{count} 个上架挂单",
  "boostsGame.subtitleSingle": "1 个上架挂单",
  "boostsGame.empty.title": "暂无 {gameName} 的挂单",
  "boostsGame.empty.body":
    "成为首位发布该游戏服务的代练 — 公测期间将获得推荐位置。",
  "boostsGame.empty.list": "发布服务",
  "boostsGame.empty.browse": "浏览其他游戏",
  "boosts.empty.title": "暂无符合筛选条件的{gameName}代练",
  "boosts.empty.descLadder":
    "尝试放宽筛选条件,或率先发布你的代练服务 — 你的商品将立即显示在此处,公测期间还能获得推荐位。",
  "boosts.empty.descNoLadder":
    "我们刚把这款游戏加入目录 — 还没有卖家发布服务。成为首位发布者,公测期间获得推荐位。",
  "boosts.empty.reset": "重置筛选",
  "boosts.empty.viewGame": "查看游戏详情",
  "boosts.empty.listService": "发布服务",
  "boosts.empty.thisGame": "此游戏",

  // ── 代练卡片(每个商品)
  "boostCard.badge.hot": "热门",
  "boostCard.badge.fast": "极速",
  "boostCard.badge.topTier": "顶级",
  "boostCard.badge.verifiedPro": "认证专家",
  "boostCard.badge.new": "新店",
  "boostCard.stockLeft": "剩 {count} 个",
  "boostCard.stockTitle": "可预订名额",
  "boostCard.orders": "{count} 单",
  "boostCard.stat.eta": "预计",
  "boostCard.stat.reply": "回复",
  "boostCard.stat.mode": "模式",
  "boostCard.stat.modePriority": "优先",
  "boostCard.stat.modeStandard": "标准",
  "boostCard.price.from": "起价",
  "boostCard.chip.escrow": "托管",
  "boostCard.chip.escrowTitle": "72 小时托管保护",
  "boostCard.chip.verified": "认证",
  "boostCard.chip.verifiedTitle": "KYC 认证代练",
  "boostCard.chip.refund": "退款",
  "boostCard.chip.refundTitle": "违反服务协议自动退款",
  "boostCard.cta.viewDetails": "查看详情",
  "boostCard.ariaView": "查看 {title}",

  // ── 卖家发布流程
  "sellerWizard.step.service": "服务",
  "sellerWizard.step.content": "封面与描述",
  "sellerWizard.step.pricing": "定价与时效",
  "sellerWizard.step.options": "选项",
  "sellerWizard.step.review": "预览与发布",
  "sellerWizard.nav.back": "返回",
  "sellerWizard.nav.next": "下一步",
  "sellerWizard.nav.publishing": "发布中…",
  "sellerWizard.nav.publish": "发布商品",
  "sellerWizard.nav.stepProgress": "第 {current} / {total} 步",
};

const zhTW: Dictionary = {
  // ── Hero
  "hero.badge": "G3MX 公開測試中",
  "hero.line1": "升級。",
  "hero.line2": "交易帳號。",
  "hero.line3": "更便宜的儲值。",
  "hero.description":
    "為代打、帳號交易與遊戲內儲值打造的遊戲化市場。支援加密貨幣或信用卡付款。認證代打、託管保護,以及真正獎勵你持續遊玩的等級系統。",
  "hero.cta.browse": "探索更多",
  "hero.cta.sell": "立即瀏覽",
  "hero.supportedTitles": "支援的遊戲",

  // ── Sidebar
  "sidebar.home": "首頁",
  "sidebar.boosts": "代打",
  "sidebar.account": "帳號",
  "sidebar.topups": "儲值",
  "sidebar.settings": "設定",
  "sidebar.profile": "個人資料",
  "sidebar.orders": "訂單",
  "sidebar.listings": "商品",
  "sidebar.comingSoon": "即將推出",
  "sidebar.listService": "發布服務",

  // ── Settings — section headers
  "settings.profile.title": "個人資料",
  "settings.personalInfo.title": "個人資訊",
  "settings.preferences.title": "偏好與安全",
  "settings.languages.title": "語言",
  "settings.languages.subtitle": "選擇您偏好的語言",
  "settings.security.title": "安全",
  "settings.security.subtitle": "雙重驗證與登入保護",
  "settings.connected.title": "已連結帳號",
  "settings.connected.subtitle": "綁定社群帳號以獲得身分認證和更快的客服支援",
  "settings.referral.title": "邀請連結",
  "settings.referral.subtitle": "每位好友首次下單都能讓你獲得經驗值與分成",

  // ── Settings — common
  "settings.field.username": "使用者名稱",
  "settings.field.email": "電子郵件",
  "settings.field.phone": "手機號碼",
  "settings.field.emailPlaceholder": "新增您的電子郵件",
  "settings.field.phonePlaceholder": "新增您的手機號碼",
  "settings.action.edit": "編輯",
  "settings.action.save": "儲存",
  "settings.action.cancel": "取消",
  "settings.action.saved": "已儲存",
  "settings.action.notSet": "未設定",
  "settings.action.link": "連結",
  "settings.action.unlink": "解除連結",

  // ── Settings — Wallet Info
  "settings.wallet.title": "錢包資訊",
  "settings.wallet.baseAddress": "Base 位址",
  "settings.wallet.baseAddressTip": "儲值與提領皆使用此 Base 位址。",
  "settings.wallet.noLinked": "尚未綁定錢包",
  "settings.wallet.topUp": "儲值",
  "settings.wallet.withdraw": "提領",
  "settings.wallet.lifetimeStats": "累計統計",
  "settings.wallet.lifetimeStatsSub": "Base 網路的鏈上總覽",
  "settings.wallet.totalToppedUp": "累計儲值",
  "settings.wallet.totalWithdrawn": "累計提領",
  "settings.wallet.boostsPurchased": "已購買的代打",
  "settings.wallet.earnedFromSales": "銷售收入",
  "settings.wallet.recentActivity": "近期紀錄",
  "settings.wallet.recentActivitySub": "儲值、提領與鏈上轉帳",
  "settings.wallet.noTransactions": "尚無交易紀錄",
  "settings.wallet.noTransactionsHelp":
    "儲值後即可開始下單。完整帳本將在下一次鏈上版本上線時同步。",

  // ── Settings — MFA callout
  "settings.mfa.title": "啟用多重驗證",
  "settings.mfa.description":
    "為您的帳號加上一道額外的驗證程序。可以使用驗證器 App、通行密鑰或其他支援的多重驗證方式。",
  "settings.mfa.enable": "啟用",
  "settings.mfa.active": "已啟用",
  "settings.mfa.heading": "雙重驗證",
  "settings.mfa.onText": "新裝置登入時會要求一次性驗證碼,透過上方的手機或電子郵件發送。",
  "settings.mfa.offText":
    "為新裝置登入加上一道驗證。強烈建議有上架中服務的帳號開啟。",

  // ── Settings — language card row
  "settings.language.active": "目前",

  // ── Settings — connected accounts
  "settings.connected.x": "X",
  "settings.connected.discord": "Discord",
  "settings.connected.xPlaceholder": "綁定您的 Twitter 帳號",
  "settings.connected.discordPlaceholder": "綁定您的 Discord 帳號",
  "settings.connected.link": "連結",
  "settings.connected.unlink": "解除連結",
  "settings.connected.linkedAs": "已連結為 @{username}",
  "settings.connected.notLinked": "尚未連結",

  // ── Settings — referral
  "settings.referral.tagline": "邀請朋友一起加入,成為收藏家!",
  "settings.referral.totalInvited": "邀請總數",
  "settings.referral.totalInvitedUser": "已邀請使用者",
  "settings.referral.xpEarned": "已獲得經驗值",

  // ── 帳號子分頁(/account/settings 頂部)
  "account.tab.orders": "訂單",
  "account.tab.listings": "商品",
  "account.tab.wallet": "錢包",
  "account.tab.settings": "設定",

  // ── 使用者選單(導覽列錢包選單)
  "userMenu.logout": "登出",
  "userMenu.copy": "複製",
  "userMenu.copied": "已複製",
  "userMenu.openInExplorer": "在瀏覽器中查看",
  "userMenu.topUp": "儲值",
  "userMenu.withdraw": "提取",
  "userMenu.referralLink": "邀請連結",
  "userMenu.operative": "玩家",
  "userMenu.walletAddress": "錢包地址",
  "userMenu.totalInvited": "已邀請",
  "userMenu.xpEarned": "經驗值",
  "userMenu.referredByPrefix": "邀請人",
  "userMenu.referredBySuffix": " · 首次下單可獲額外獎勵",
  "userMenu.referralTagline": "邀請好友加入 — 獲得經驗值和好友首次下單的分成。",

  // ── 代練瀏覽頁面(無結果狀態)
  "sidebar.boosts.browse": "瀏覽",
  "sidebar.boosts.more": "更多…",
  "boostsIntro.eyebrow": "G3MX 代練",
  "boostsIntro.title": "跳過苦修,與認證高手一同上分",
  "boostsIntro.subtitle":
    "鏈上託管、即時配對、遊戲化經驗獎勵。支援 39 款熱門遊戲,加密貨幣付款。",
  "boostsIntro.step1.title": "選擇你的遊戲",
  "boostsIntro.step1.body":
    "從 39 款 FPS、MOBA、大逃殺等熱門遊戲中選擇。每款遊戲都有專屬代練。",
  "boostsIntro.step2.title": "配對認證高手",
  "boostsIntro.step2.body":
    "瀏覽評分、回應時間和評價。依段位、地區或服務類型篩選。找到合適的直接下單。",
  "boostsIntro.step3.title": "鏈上託管付款",
  "boostsIntro.step3.body":
    "你的資金鎖定在智能合約金庫中,直到代練完成交付。72 小時 SLA、未完成可退款、1% 平台費。",
  "boostsIntro.cta.browse": "瀏覽代練",
  "boostsIntro.cta.list": "發布服務",
  "boostsIntro.stat.games": "支援遊戲",
  "boostsIntro.stat.escrow": "託管保護",
  "boostsIntro.stat.fee": "平台費率",
  "boostsBrowse.title": "按遊戲瀏覽",
  "boostsBrowse.subtitle": "{count} 款遊戲 · 選擇查看當前上架",
  "boostsBrowse.sort.label": "排序",
  "boostsBrowse.sort.priceAsc": "價格:由低至高",
  "boostsBrowse.sort.priceDesc": "價格:由高至低",
  "boostsBrowse.sort.popular": "最熱門",
  "boostsBrowse.sort.alphabetical": "A–Z",
  "boostsBrowse.card.fromPrice": "起售 ${price}",
  "boostsBrowse.card.listingCount": "{count} 個掛單",
  "boostsBrowse.card.singleListing": "1 個掛單",
  "boostsBrowse.card.zeroListings": "即將上線",
  "boostsBrowse.card.viewBoosts": "查看代練",
  "boostsBrowse.card.aria": "瀏覽 {gameName} 代練",
  "boostsBrowse.search.placeholder": "搜尋遊戲 — 特戰英豪、英雄聯盟、原神…",
  "boostsGame.backToAll": "全部遊戲",
  "boostsGame.titleSuffix": "代練",
  "boostsGame.subtitle": "{count} 個上架掛單",
  "boostsGame.subtitleSingle": "1 個上架掛單",
  "boostsGame.empty.title": "暫無 {gameName} 的掛單",
  "boostsGame.empty.body":
    "成為首位發布該遊戲服務的代練 — 公測期間將獲得推薦位置。",
  "boostsGame.empty.list": "發布服務",
  "boostsGame.empty.browse": "瀏覽其他遊戲",
  "boosts.empty.title": "暫無符合篩選條件的{gameName}代練",
  "boosts.empty.descLadder":
    "嘗試放寬篩選條件,或率先發布你的代練服務 — 你的商品將立即顯示於此,公測期間還能取得推薦位。",
  "boosts.empty.descNoLadder":
    "我們剛把這款遊戲加入目錄 — 還沒有賣家發布服務。成為首位發布者,公測期間取得推薦位。",
  "boosts.empty.reset": "重置篩選",
  "boosts.empty.viewGame": "查看遊戲詳情",
  "boosts.empty.listService": "發布服務",
  "boosts.empty.thisGame": "此遊戲",

  // ── 代練卡片(每個商品)
  "boostCard.badge.hot": "熱門",
  "boostCard.badge.fast": "極速",
  "boostCard.badge.topTier": "頂級",
  "boostCard.badge.verifiedPro": "認證專家",
  "boostCard.badge.new": "新店",
  "boostCard.stockLeft": "剩 {count} 個",
  "boostCard.stockTitle": "可預訂名額",
  "boostCard.orders": "{count} 單",
  "boostCard.stat.eta": "預計",
  "boostCard.stat.reply": "回覆",
  "boostCard.stat.mode": "模式",
  "boostCard.stat.modePriority": "優先",
  "boostCard.stat.modeStandard": "標準",
  "boostCard.price.from": "起價",
  "boostCard.chip.escrow": "託管",
  "boostCard.chip.escrowTitle": "72 小時託管保護",
  "boostCard.chip.verified": "認證",
  "boostCard.chip.verifiedTitle": "KYC 認證代練",
  "boostCard.chip.refund": "退款",
  "boostCard.chip.refundTitle": "違反服務協議自動退款",
  "boostCard.cta.viewDetails": "查看詳情",
  "boostCard.ariaView": "查看 {title}",

  // ── 賣家發布流程
  "sellerWizard.step.service": "服務",
  "sellerWizard.step.content": "封面與描述",
  "sellerWizard.step.pricing": "定價與時效",
  "sellerWizard.step.options": "選項",
  "sellerWizard.step.review": "預覽與發布",
  "sellerWizard.nav.back": "返回",
  "sellerWizard.nav.next": "下一步",
  "sellerWizard.nav.publishing": "發布中…",
  "sellerWizard.nav.publish": "發布商品",
  "sellerWizard.nav.stepProgress": "第 {current} / {total} 步",
};

export const DICTIONARIES: Record<Locale, Dictionary> = {
  en,
  "zh-CN": zhCN,
  "zh-TW": zhTW,
};

/**
 * Translate a key. Falls back to English, then to the key itself.
 * Supports `{var}` interpolation via the optional `vars` param.
 */
export function translate(
  locale: Locale,
  key: string,
  vars?: Record<string, string | number>,
): string {
  const dict = DICTIONARIES[locale] ?? DICTIONARIES.en;
  let value = dict[key] ?? DICTIONARIES.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      value = value.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
    }
  }
  return value;
}
