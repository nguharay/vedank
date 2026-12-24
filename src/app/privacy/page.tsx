import type { Metadata } from "next";
import Link from "next/link";

/* The privacy policy the App Store and Google Play link to. Japanese first,
   English below. Kept plain and short on purpose: players of every age use
   the app, many of them children, and parents read this. Update the date when anything changes. */
export const metadata: Metadata = {
  title: "プライバシーポリシー | Privacy Policy · VedAnk",
  description: "インド式数学ゲーム (VedAnk Sprint) privacy policy",
};

const UPDATED = "2026-12-24";
const CONTACT = "vedankac@gmail.com";

export default function PrivacyPage() {
  return (
    <main className="legal">
      {/* the installed app has no browser back button, so the page brings its own, always in view */}
      <nav className="legal-bar">
        <Link className="legal-back" href="/">← もどる · Back</Link>
        <span><a href="#ja">日本語</a><a href="#en">English</a></span>
      </nav>
      <h1 id="ja">プライバシーポリシー</h1>
      <p className="legal-date">最終更新日: {UPDATED}</p>
      <p>VedAnk Academy（以下「私たち」）は、インド式数学のゲームアプリ「インド式数学ゲーム」（英語名: VedAnk Sprint、ウェブサイト game.vedankacademy.com と iOS・Android アプリ）で、利用者の情報を次のとおり取り扱います。</p>

      <h2>1. 集める情報</h2>
      <ul>
        <li><b>アカウント情報:</b> メールアドレス、名前、ユーザー名、パスワード（暗号化して保存）、国、使う言語。電話番号は入力した場合のみ。</li>
        <li><b>学習・ゲームの記録:</b> クリアしたステージ、星、連続記録、毎日のチャレンジの結果、まちがえた問題、友だち・クラス・対戦の記録。</li>
        <li><b>利用状況:</b> どの画面やゲームを使ったか、端末やブラウザの種類など。アプリの改善のためだけに使います。</li>
      </ul>
      <p>アカウントを作らずに「おためし」で遊ぶ場合、記録は端末の中だけに保存されます。</p>

      <h2>2. 使う目的</h2>
      <ul>
        <li>ログインと、進み具合の保存・表示</li>
        <li>リーグ、毎日のチャレンジ、友だち・クラス・対戦の機能（ほかの利用者には<b>名前と成績だけ</b>が表示されます。メールアドレスや電話番号は表示しません）</li>
        <li>お知らせ（毎日のチャレンジのリマインダーなど。設定でいつでも止められます）</li>
        <li>アプリの不具合の修正と改善</li>
      </ul>

      <h2>3. 第三者への提供</h2>
      <p>個人情報を売ったり、広告のために提供したりすることはありません。アプリに広告はありません。サービスの運営のため、次の会社のサービスを使っています: Vercel（ホスティング）、Neon（データベース）、Google アナリティクス・Microsoft Clarity（利用状況の分析、導入している場合）。</p>

      <h2>4. 利用できる人</h2>
      <p>このアプリは、子どもから大人まで、どなたでも使えます。お子さまが使っている場合、保護者の方は下の連絡先から、お子さまの情報の確認・削除を求めることができます。</p>

      <h2>5. アカウントと情報の削除</h2>
      <p>アプリのメニューの「アカウントを削除」から、いつでもアカウントと記録をすべて削除できます。削除した情報はもとにもどせません。メールでのご依頼でも削除します。</p>

      <h2>6. 安全管理</h2>
      <p>通信は暗号化（HTTPS）し、パスワードはそのまま保存せず暗号化しています。</p>

      <h2>7. お問い合わせ</h2>
      <p>VedAnk Academy · <a href={`mailto:${CONTACT}`}>{CONTACT}</a></p>

      <hr />

      <h1 id="en">Privacy Policy</h1>
      <p className="legal-date">Last updated: {UPDATED}</p>
      <p>VedAnk Academy (&ldquo;we&rdquo;) runs VedAnk Sprint, a Vedic maths game (the website game.vedankacademy.com and the iOS and Android apps). This is how we handle your information.</p>

      <h2>1. What we collect</h2>
      <ul>
        <li><b>Account details:</b> email address, name, username, password (stored encrypted), country and language. Phone number only if you enter one.</li>
        <li><b>Learning and game records:</b> stages cleared, stars, streaks, Daily Challenge results, questions you got wrong, and friend, class and match records.</li>
        <li><b>Usage:</b> which screens and games you use and your device or browser type, used only to improve the app.</li>
      </ul>
      <p>If you play as a guest without an account, your progress stays on your device only.</p>

      <h2>2. How we use it</h2>
      <ul>
        <li>Signing you in and saving and showing your progress</li>
        <li>Leagues, the Daily Challenge, friends, classes and matches (other players see <b>only your name and results</b>, never your email or phone number)</li>
        <li>Reminders, such as the Daily Challenge reminder, which you can turn off at any time</li>
        <li>Fixing problems and improving the app</li>
      </ul>

      <h2>3. Sharing</h2>
      <p>We never sell personal information or share it for advertising, and the app has no ads. To run the service we use: Vercel (hosting), Neon (database), and Google Analytics and Microsoft Clarity (usage analytics, where enabled).</p>

      <h2>4. Who can use it</h2>
      <p>The app is for everyone, children and adults alike. If a child uses it, a parent can ask us to review or delete the child&rsquo;s information using the contact below.</p>

      <h2>5. Deleting your account</h2>
      <p>You can delete your account and all your records at any time from &ldquo;Delete account&rdquo; in the app menu. Deleted information cannot be recovered. You can also ask us by email.</p>

      <h2>6. Security</h2>
      <p>All traffic is encrypted (HTTPS), and passwords are never stored as plain text.</p>

      <h2>7. Contact</h2>
      <p>VedAnk Academy · <a href={`mailto:${CONTACT}`}>{CONTACT}</a></p>

      <hr />
      <p>© 2026 VedAnk Academy. All rights reserved. 無断転載・複製を禁じます。</p>
    </main>
  );
}
