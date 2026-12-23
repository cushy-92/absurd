      async connectCentral({ username, password, groupName, portalConsent }) {
        const user = auth.currentUser;
        if (!user?.emailVerified) throw new Error('Подтверди почту в Absurd.');
        username = String(username || '').trim();
        password = String(password || '');
        groupName = String(groupName || '').trim();
        if (!username || username.length > 200 || !password || password.length > 500) {
          throw new Error('Проверь логин и пароль СПбПУ.');
        }
        if (!/^[\p{L}\p{N}][\p{L}\p{N}/ ._-]{0,79}$/u.test(groupName)) {
          throw new Error('Проверь номер группы.');
        }
        const encrypted = await encryptPolytechCredentials(username, password, portalConsent===true);
        if (auth.currentUser !== user) throw new Error('Аккаунт изменился. Подключи СПбПУ ещё раз.');
        const batch = firebase.firestore().batch();
        batch.set(polytechRef('polytechConnections'), { ...encrypted, groupName, active: true });
        batch.set(polytechRef('polytechLinks'), { botUid: CENTRAL_BOT_UID });
        await batch.commit();
      },
