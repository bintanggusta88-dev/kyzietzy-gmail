  const verify = async () => {
    if (code.trim().length !== 6) {
      setError("Masukkan 6 digit kode dari email.");
      return;
    }
    setLoading(true);
    setError(null);
    const cleanToken = code.trim();
    let { error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token: cleanToken,
      type: "email",
    });
    if (verifyError) {
      const signupRes = await supabase.auth.verifyOtp({
        email,
        token: cleanToken,
        type: "signup",
      });
      verifyError = signupRes.error;
    }
    if (verifyError) {
      setLoading(false);
      setError("Kode tidak valid atau sudah kedaluwarsa.");
      return;
    }
    try {
      await updateMyProfile({ full_name: fullName.trim() });
    } catch {
      // profile completion is retried by the workspace loader
    }
    setLoading(false);
    navigate("/dashboard", { replace: true });
  };
