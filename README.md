# 쬐mi석프로야구

한 타이밍으로 승부하는 오리지널 브라우저 야구 게임입니다. 투구를 시작한 뒤 타이밍에 맞춰 스윙하고, 9회까지 경기를 이어가세요. 경기 플레이는 로그인 없이도 가능하며, Supabase 계정으로 로그인하면 경기 결과를 저장할 수 있습니다.

## 로컬 실행

`index.html`을 브라우저에서 열거나 정적 파일 서버로 실행하세요. 외부 Supabase 설정 전에도 야구 게임은 플레이할 수 있습니다.

## Supabase 로그인 및 경기 기록 설정

1. Supabase 프로젝트를 만들고 **Project URL**과 **anon/publishable key**를 확인합니다.
2. `supabase-config.js`에 두 값을 입력합니다.
3. Supabase SQL Editor에서 `supabase/schema.sql`을 실행해 경기 기록 테이블과 사용자별 RLS 정책을 만듭니다.
4. Supabase Authentication의 이메일 로그인 설정을 확인합니다. GitHub Pages 주소를 인증 리디렉션 허용 목록에 추가하세요.

브라우저에 넣는 anon/publishable key는 공개 키입니다. `service_role` 키나 비밀 키를 이 저장소에 넣지 마세요. 데이터 접근은 `game_results`의 Row Level Security 정책으로 제한됩니다.

## GitHub Pages 배포

저장소의 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 설정합니다. `main` 브랜치에 변경 사항을 푸시하면 `.github/workflows/pages.yml`이 사이트를 배포합니다.

Supabase 프로젝트 키를 설정하기 전에도 게임은 공개되지만 로그인 및 경기 결과 저장은 비활성화됩니다.

## 조작

- **투구 시작**을 눌러 공을 던집니다.
- 공이 날아올 때 **스윙!** 버튼 또는 경기장 영역을 눌러 타격합니다.
- **새 경기 시작**으로 언제든 경기를 다시 시작할 수 있습니다.
