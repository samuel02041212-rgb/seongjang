import { Redirect } from 'expo-router';

/** 카카오 로그인 후 돌아오는 주소. 결과는 로그인 화면이 받으므로 홈으로 보낸다. */
export default function AuthReturn() {
  return <Redirect href="/" />;
}
