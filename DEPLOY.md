# KOREA, RANKED. 외부 배포 가이드 (Deployment Guide)

이 프로젝트는 **Next.js 16 + TypeScript + Tailwind CSS**로 제작되어, **Vercel** 또는 **Cloudflare Pages**, **Netlify** 등에 클릭 몇 번으로 즉시 무료 배포할 수 있습니다.

---

## 방법 1. Vercel로 배포하기 (가장 추천 ⭐⭐⭐⭐⭐)
Next.js 공식 플랫폼인 **Vercel**에 배포하면 전 세계 어디서든 빠른 속도와 무료 HTTPS 도메인(`*.vercel.app`)이 주어집니다.

### 옵션 A: 터미널에서 CLI로 1분 만에 배포
1. 터미널(PowerShell 또는 CMD)에서 `korea-ranked` 폴더로 이동합니다.
2. 아래 명령어를 실행합니다:
   ```bash
   npx vercel
   ```
3. 안내 메시지에 따라:
   - `Log in to Vercel`: GitHub 또는 이메일로 로그인
   - `Set up and deploy?`: `y` 입력
   - 프로젝트 설정(Scope, Project name 등)은 모두 `Enter` 키로 기본값 선택
4. 배포가 완료되면 즉시 공유 가능한 외부 URL(`https://korea-ranked-xxx.vercel.app`)이 출력됩니다.

---

### 옵션 B: GitHub 저장소 연동으로 배포 (지속적인 관리 추천)
1. **GitHub**([github.com](https://github.com))에서 새 Repository 생성 (예: `korea-ranked`)
2. 터미널에서 로컬 코드를 GitHub에 푸시:
   ```bash
   git remote add origin https://github.com/<본인아이디>/korea-ranked.git
   git push -u origin main
   ```
3. [vercel.com](https://vercel.com)에 로그인 후 **[Add New...]** -> **[Project]** 클릭
4. 방금 올린 `korea-ranked` 저장소를 **[Import]**하고 **[Deploy]** 클릭!
5. 1~2분 후 정식 도메인이 생성되며 배포 완료됩니다.

---

## 방법 2. 지금 당장 외부 모바일/외부 PC에서 테스트하기 (임시 터널링)
컴퓨터의 개발 서버(`http://localhost:3100`)를 켜둔 상태에서 다른 사람이나 스마트폰으로 즉시 접속해보고 싶다면:

```bash
# ngrok 이용 시 (무료 토큰 필요)
npx ngrok http 3100

# 또는 localtunnel
npx localtunnel --port 3100
```
출력되는 임시 URL로 접속하면 바로 외부에서 접속할 수 있습니다.
