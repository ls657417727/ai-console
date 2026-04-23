import { sm4 } from 'sm-crypto'

const LOGIN_PASSWORD_KEY = '0123456789abcdeffedcba9876543210'

export const handleEncrypt = async (password: string): Promise<string> => {
  return sm4.encrypt(password, LOGIN_PASSWORD_KEY)
}
