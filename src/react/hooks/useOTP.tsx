import { useCallback, useRef, useState } from "react";
import { useAuth } from "./useAuth";

export function useOTP() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [pendingUser, setPendingUser] = useState<{
    name: string;
    email: string;
  } | null>(null);
  const { signInWithEmail } = useAuth();

  const promiseRef = useRef<{
    resolve: (value: boolean) => void;
    reject: (reason?: Error) => void;
  } | null>(null);

  const requestVerification = useCallback(
    async (name: string, email: string) => {
      try {
        setIsLoading(true);
        setPendingUser({ name, email });
        await signInWithEmail(name, email);
        setIsOpen(true);

        if (promiseRef.current) {
          promiseRef.current.reject(new Error("Overridden by new request"));
        }

        return new Promise<boolean>((resolve, reject) => {
          promiseRef.current = { resolve, reject };
        });
      } catch (error) {
        console.error(error);
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    [signInWithEmail]
  );

  const resendVerification = useCallback(async () => {
    if (!pendingUser) return;
    try {
      setIsLoading(true);
      setTimeout(() => {}, 5000);
      await signInWithEmail(pendingUser.name, pendingUser.email);
    } catch (error) {
      console.error(error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [signInWithEmail, pendingUser]);

  const handleSuccess = useCallback(() => {
    if (promiseRef.current) {
      promiseRef.current.resolve(true);
      promiseRef.current = null;
    }
    setIsOpen(false);
    setPendingUser(null);
  }, []);

  const handleClose = useCallback(() => {
    if (promiseRef.current) {
      promiseRef.current.reject(new Error("Verification canceled"));
      promiseRef.current = null;
    }
    setIsOpen(false);
    setPendingUser(null);
  }, []);

  return {
    isOpen,
    isLoading,
    requestVerification,
    handleSuccess,
    handleClose,
    resendVerification,
  };
}
